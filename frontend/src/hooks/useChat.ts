import { useCallback, useEffect, useRef } from 'react';
import { useChatStore, useConfigStore, useToastStore } from '../store';
import { llmService } from '../services';
import type { Message } from '../../../shared/types';

export function useChat() {
  const store = useChatStore();
  const configStore = useConfigStore();
  const toast = useToastStore();
  const abortControllerRef = useRef<AbortController | null>(null);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      store.setStreaming(false);
      store.setLoading(false);
    }
  }, [store]);

  const createNewChat = useCallback(async (title?: string) => {
    try {
      store.setLoading(true);
      const chat = await llmService.createChat(title);
      store.addChat(chat);
      store.setActiveChat(chat.id);
      return chat;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to create chat';
      toast.addToast(msg);
      console.error('Failed to create chat:', error);
      throw error;
    } finally {
      store.setLoading(false);
    }
  }, [store, toast]);

  const sendMessage = useCallback(async (content: string) => {
    const activeChat = store.getActiveChat();
    if (!activeChat) {
      throw new Error('No active chat');
    }

    // Abort previous request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: Date.now()
    };

    store.addMessage(activeChat.id, userMessage);
    store.setLoading(true);
    store.setStreaming(true);

    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      timestamp: Date.now()
    };

    store.addMessage(activeChat.id, assistantMessage);

    try {
      let currentFullContent = '';
      
      const response = await llmService.chat(
        activeChat.id,
        [...activeChat.messages, userMessage],
        configStore.config.llm,
        (chunk, toolEvent, reasoning) => {
          if (reasoning) {
            const now = Date.now();
            if (!currentFullContent.includes('<think')) {
              currentFullContent += `<think timestamp="${now}">\n${reasoning}`;
            } else {
              const lastThinkOpen = currentFullContent.lastIndexOf('<think');
              const lastThinkClose = currentFullContent.lastIndexOf('</think>');
              
              if (lastThinkClose > lastThinkOpen) {
                currentFullContent += `\n\n<think timestamp="${now}">\n${reasoning}`;
              } else {
                currentFullContent += reasoning;
              }
            }
            store.updateMessage(activeChat.id, assistantMessage.id, { content: currentFullContent });
          }

          if (chunk) {
            const lastThinkOpen = currentFullContent.lastIndexOf('<think');
            const lastThinkClose = currentFullContent.lastIndexOf('</think>');
            
            if (lastThinkOpen !== -1 && lastThinkClose < lastThinkOpen) {
              currentFullContent += '\n</think>';
            }
            
            // If the content is starting right after a think block, 
            // ensure we don't add massive padding
            if (currentFullContent.endsWith('</think>')) {
                currentFullContent += '\n\n';
            }
            
            currentFullContent += chunk;
            store.updateMessage(activeChat.id, assistantMessage.id, { content: currentFullContent });
          }

          if (toolEvent) {
            // Close ANY open think block before a tool call starts
            const lastThinkOpen = currentFullContent.lastIndexOf('<think');
            const lastThinkClose = currentFullContent.lastIndexOf('</think>');
            
            if (lastThinkOpen !== -1 && lastThinkClose < lastThinkOpen) {
              currentFullContent += '\n</think>\n\n';
              store.updateMessage(activeChat.id, assistantMessage.id, { content: currentFullContent });
            }

            const currentChat = store.chats.find(c => c.id === activeChat.id);
            const currentMsg = currentChat?.messages.find(m => m.id === assistantMessage.id);
            const toolCalls = [...(currentMsg?.toolCalls || [])];

            const tcId = toolEvent.id;
            const existingIdx = toolCalls.findIndex(tc => tc.id === tcId);

            if (toolEvent.action === 'call') {
              if (existingIdx === -1) {
                toolCalls.push({
                  id: tcId,
                  name: toolEvent.function?.name || 'tool',
                  args: JSON.parse(toolEvent.function?.arguments || '{}'),
                  state: 'calling',
                  timestamp: Date.now()
                });
              }
            } else if (toolEvent.action === 'result') {
              if (existingIdx !== -1) {
                toolCalls[existingIdx] = { 
                  ...toolCalls[existingIdx], 
                  result: toolEvent.result, 
                  state: 'result' 
                };
              } else {
                toolCalls.push({
                  id: tcId,
                  name: toolEvent.function?.name || 'tool',
                  args: JSON.parse(toolEvent.function?.arguments || '{}'),
                  result: toolEvent.result,
                  state: 'result',
                  timestamp: Date.now()
                });
              }
            }

            store.updateMessage(activeChat.id, assistantMessage.id, { toolCalls });
          }
        },
        abortControllerRef.current.signal
      );

      // IMPORTANT: Use currentFullContent instead of 'response' if response is missing reasoning
      const finalContent = currentFullContent || response;
      store.updateMessage(activeChat.id, assistantMessage.id, { content: finalContent });
      return finalContent;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return '';
      }
      const msg = error instanceof Error ? error.message : 'Failed to send message';
      toast.addToast(msg);
      // Remove the failed message
      store.updateChat(activeChat.id, {
        messages: store.chats.find(c => c.id === activeChat.id)?.messages.filter(m => m.id !== userMessage.id && m.id !== assistantMessage.id) || []
      });
      console.error('Failed to send message:', error);
      throw error;
    } finally {
      abortControllerRef.current = null;
      store.setLoading(false);
      store.setStreaming(false);
    }
  }, [store, configStore.config.llm, toast]);

  const loadChats = useCallback(async () => {
    try {
      store.setLoading(true);
      const chats = await llmService.getChats();
      store.setChats(chats);

      if (chats.length > 0) {
        if (!store.activeChatId) {
          store.setActiveChat(chats[0].id);
        }
      } else {
        await createNewChat();
      }
    } catch (error) {
      console.error('Failed to load chats:', error);
    } finally {
      store.setLoading(false);
    }
  }, []);

  const loadChat = useCallback(async (id: string) => {
    try {
      store.setLoading(true);
      const chat = await llmService.getChat(id);

      store.setChats(
        store.chats.map((c) => (c.id === id ? chat : c))
      );

      store.setActiveChat(id);
      return chat;
    } catch (error) {
      console.error('Failed to load chat:', error);
      throw error;
    } finally {
      store.setLoading(false);
    }
  }, []);

  const deleteChat = useCallback(async (id: string) => {
    try {
      await llmService.deleteChat(id);
      store.deleteChat(id);
    } catch (error) {
      console.error('Failed to delete chat:', error);
      throw error;
    }
  }, []);

  useEffect(() => {
    loadChats();
  }, []);

  return {
    chats: store.chats,
    activeChatId: store.activeChatId,
    activeChat: store.getActiveChat(),
    isLoading: store.isLoading,
    isStreaming: store.isStreaming,
    createNewChat,
    sendMessage,
    stopGeneration,
    loadChat,
    deleteChat,
    setActiveChat: store.setActiveChat
  };
}