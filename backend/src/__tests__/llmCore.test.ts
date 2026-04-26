import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Message } from 'shared/types';

vi.mock('@ai-sdk/openai-compatible', () => ({
  createOpenAICompatible: vi.fn(() => vi.fn(() => 'mock-model'))
}));

vi.mock('../config.js', () => ({
  getConfig: vi.fn(() => ({
    llm: { provider: 'openai', model: 'gpt-4o', apiKey: 'test-key', baseUrl: 'https://api.openai.com/v1' }
  })),
  resolveApiKey: vi.fn(() => 'test-key'),
  resolveBaseUrl: vi.fn(() => 'https://api.openai.com/v1')
}));

vi.mock('../apis/mcpApi.js', () => ({
  getMCPToolsForLLM: vi.fn().mockResolvedValue([]),
  executeMCPTool: vi.fn().mockResolvedValue({ result: 'tool result' })
}));

describe('LLM Module Exports', () => {
  it('should export chat function', async () => {
    const { chat } = await import('../llms/llm.js');
    expect(chat).toBeDefined();
    expect(typeof chat).toBe('function');
  });

  it('should export streamChat function', async () => {
    const { streamChat } = await import('../llms/llm.js');
    expect(streamChat).toBeDefined();
    expect(typeof streamChat).toBe('function');
  });
});