import type { Message, Chat, LLMRequest, LLMConfig } from '../../../shared/types';

const API_BASE = '/api';

export const llmService = {
  async chat(chatId: string, messages: Message[], config: LLMConfig, onChunk?: (chunk: string) => void): Promise<string> {
    const response = await fetch(`${API_BASE}/openai/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        model: config.model || 'default', 
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        stream: !!onChunk 
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.error || `LLM error: ${response.statusText}`);
    }

    if (onChunk && response.body) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter((l) => l.startsWith('data: '));

        for (const line of lines) {
          const data = line.slice(5);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content || '';
            fullContent += content;
            onChunk(content);
          } catch {
            // Skip invalid JSON
          }
        }
      }

      return fullContent;
    }

    const result = await response.json();
    return result.choices?.[0]?.message?.content || '';
  },

  async createChat(title?: string): Promise<Chat> {
    const response = await fetch(`${API_BASE}/chats`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title || 'New Chat' })
    });

    if (!response.ok) {
      throw new Error(`Create chat error: ${response.statusText}`);
    }

    return response.json();
  },

  async getChats(): Promise<Chat[]> {
    const response = await fetch(`${API_BASE}/chats`);

    if (!response.ok) {
      throw new Error(`Get chats error: ${response.statusText}`);
    }

    return response.json();
  },

  async getChat(id: string): Promise<Chat> {
    const response = await fetch(`${API_BASE}/chats/${id}`);

    if (!response.ok) {
      throw new Error(`Get chat error: ${response.statusText}`);
    }

    return response.json();
  },

  async deleteChat(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/chats/${id}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      throw new Error(`Delete chat error: ${response.statusText}`);
    }
  }
};