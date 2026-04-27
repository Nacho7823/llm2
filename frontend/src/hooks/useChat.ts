import { useCallback, useEffect } from 'react';
import { useChatStore, useConfigStore, useToastStore } from '../store';
import { llmService } from '../services';
import type { Message } from '../../../shared/types';

export function useChat() {
  const store = useChatStore();
  const configStore = useConfigStore();
  const toast = useToastStore();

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
  }, []);

  const sendMessage = useCallback(async (content: string) => {
    const activeChat = store.getActiveChat();
    if (!activeChat) {
      throw new Error('No active chat');
    }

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
      let accumulatedContent = '';
      const response = await llmService.chat(
        activeChat.id,
        [...activeChat.messages, userMessage],
        configStore.config.llm,
        (chunk) => {
          accumulatedContent += chunk;
          store.updateMessage(activeChat.id, assistantMessage.id, accumulatedContent);
        }
      );

      store.updateMessage(activeChat.id, assistantMessage.id, response);
      return response;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to send message';
      toast.addToast(msg);
      // Remove the failed message
      store.updateChat(activeChat.id, {
        messages: store.chats.find(c => c.id === activeChat.id)?.messages.filter(m => m.id !== userMessage.id && m.id !== assistantMessage.id) || []
      });
      console.error('Failed to send message:', error);
      throw error;
    } finally {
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
    loadChat,
    deleteChat,
    setActiveChat: store.setActiveChat
  };
}