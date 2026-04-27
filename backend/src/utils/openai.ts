import { Message } from 'shared/types';

export interface OpenAIResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message?: { role: string; content: string };
    delta?: { role?: string; content?: string };
    finish_reason: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Formats a single SSE chunk for OpenAI compatibility.
 */
export function formatSSEChunk(id: string, created: number, model: string, content: string | null, role?: string): string {
  const chunk: OpenAIResponse = {
    id,
    object: 'chat.completion.chunk',
    created,
    model,
    choices: [{
      index: 0,
      delta: content !== null ? { content } : (role ? { role } : {}),
      finish_reason: content === null ? 'stop' : null
    }]
  };
  return `data: ${JSON.stringify(chunk)}\n\n`;
}

/**
 * Creates a standard Chat Completion response object.
 */
export function createChatResponse(model: string, text: string): OpenAIResponse {
  return {
    id: `chatcmpl-${crypto.randomUUID()}`,
    object: 'chat.completion',
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{
      index: 0,
      message: { role: 'assistant', content: text },
      finish_reason: 'stop'
    }],
    usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 }
  };
}

/**
 * Converts OpenAI-style messages to the application's internal Message format.
 */
export function convertToInternalMessages(messages: any[]): Message[] {
  return messages.map((m: any) => ({
    id: crypto.randomUUID(),
    role: m.role as 'system' | 'user' | 'assistant',
    content: m.content,
    timestamp: Date.now()
  }));
}
