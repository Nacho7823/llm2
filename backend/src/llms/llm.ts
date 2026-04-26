import type { Message } from '../../shared/types';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateText, streamText } from 'ai';
import type { LLMConfig } from '../config.js';
import { resolveApiKey, resolveBaseUrl } from '../config.js';

export interface LLMChatOptions {
  messages: Message[];
  config: LLMConfig;
}

function createProvider(config: LLMConfig) {
  const providerName = config.provider || 'openai';
  const apiKey = resolveApiKey(providerName, config.apiKey);
  const baseUrl = resolveBaseUrl(providerName, config.baseUrl) || 'https://api.openai.com/v1';

  return createOpenAICompatible({
    name: providerName,
    apiKey: apiKey,
    baseURL: baseUrl
  });
}

export async function chat({ messages, config }: LLMChatOptions): Promise<string> {
  const provider = createProvider(config);

  try {
    const { text } = await generateText({
      model: provider(config.model || 'gpt-4o'),
      messages: messages.map(m => ({ role: m.role, content: m.content }))
    });
    return text;
  } catch (error) {
    console.error('LLM Error:', error);
    throw new Error(error instanceof Error ? error.message : 'LLM request failed');
  }
}

export async function streamChat(
  { messages, config }: LLMChatOptions,
  onChunk: (chunk: string) => void
): Promise<string> {
  const provider = createProvider(config);

  const result = streamText({
    model: provider(config.model || 'gpt-4o'),
    messages: messages.map(m => ({ role: m.role, content: m.content }))
  });

  let fullText = '';
  for await (const chunk of result.textStream) {
    fullText += chunk;
    onChunk(chunk);
  }

  return fullText;
}

export default { chat, streamChat };