import { Message, Chat, LLMConfig } from '../../../shared/types';

const API_BASE = '/api';

export const llmService = {
  async chat(
    chatId: string, 
    messages: Message[], 
    config: LLMConfig, 
    onChunk?: (chunk: string, toolEvent?: any, reasoning?: string) => void,
    signal?: AbortSignal
  ): Promise<string> {
    const response = await fetch(`${API_BASE}/openai/v1/chat/completions`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'x-chat-id': chatId
      },
      signal,
      body: JSON.stringify({ 
        model: config.model || 'default', 
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        stream: !!onChunk,
        temperature: config.temperature,
        max_tokens: config.maxTokens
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
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim();
            if (data === '[DONE]' || !data) continue;

            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta;
              const content = delta?.content || '';
              const reasoning = delta?.reasoning_content || '';
              const toolCalls = delta?.tool_calls;

              if (content) {
                fullContent += content;
                onChunk(content);
              }

              if (reasoning) {
                onChunk('', undefined, reasoning);
              }

              if (toolCalls && toolCalls.length > 0) {
                onChunk('', toolCalls[0]);
              }
            } catch (e) {
              console.warn('[llmService] Error parsing SSE data:', data, e);
            }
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

  async deleteChat(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/chats/${id}`, {
      method: 'DELETE'
    });

    if (!response.ok) {
      throw new Error('Failed to delete chat');
    }
  },

  async getChats(): Promise<Chat[]> {
    const response = await fetch(`${API_BASE}/chats`);
    if (!response.ok) throw new Error('Failed to fetch chats');
    return response.json();
  },

  async updateChat(id: string, updates: Partial<Chat>): Promise<Chat> {
    const response = await fetch(`${API_BASE}/chats/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (!response.ok) throw new Error('Failed to update chat');
    return response.json();
  },

  async fetchModels(): Promise<string[]> {
    const response = await fetch(`${API_BASE}/openai/v1/models`);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `Fetch models error: ${response.statusText}`);
    }
    const data = await response.json();
    return data.data?.map((m: any) => m.id).sort() || [];
  }
};