import { Message, OpenAIResponse } from '../../../shared/types/index.js';

/**
 * Formats a single SSE chunk for OpenAI compatibility.
 */
export function formatSSEChunk(
  id: string, 
  created: number, 
  model: string, 
  content: string | null, 
  role?: string,
  reasoning?: string
): string {
  const delta: any = {};
  if (content !== null) delta.content = content;
  if (reasoning) delta.reasoning_content = reasoning;
  if (role) delta.role = role;

  const chunk: OpenAIResponse = {
    id,
    object: 'chat.completion.chunk',
    created,
    model,
    choices: [{
      index: 0,
      delta,
      finish_reason: content === null && !reasoning ? 'stop' : null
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
