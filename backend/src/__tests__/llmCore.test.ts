import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Message } from 'shared/types';
import { mcpService } from '../services/MCPService.js';

vi.mock('@ai-sdk/openai-compatible', () => ({
  createOpenAICompatible: vi.fn(() => vi.fn(() => 'mock-model'))
}));

vi.mock('ai', () => ({
  generateText: vi.fn(),
  streamText: vi.fn(),
  jsonSchema: vi.fn((schema) => schema),
  stepCountIs: vi.fn()
}));

vi.mock('../config.js', () => ({
  getConfig: vi.fn(() => ({
    llm: { provider: 'openai', model: 'gpt-4o', apiKey: 'test-key', baseUrl: 'https://api.openai.com/v1' }
  })),
  resolveApiKey: vi.fn(() => 'test-key'),
  resolveBaseUrl: vi.fn(() => 'https://api.openai.com/v1')
}));

vi.mock('../services/MCPService.js', () => ({
  mcpService: {
    getToolsForLLM: vi.fn().mockResolvedValue([]),
    executeTool: vi.fn().mockResolvedValue({ result: 'tool result' })
  }
}));

describe('LLM Module Exports', () => {
  it('should export chat function', async () => {
    const { chat } = await import('../services/llm.js');
    expect(chat).toBeDefined();
    expect(typeof chat).toBe('function');
  });

  it('should export streamChat function', async () => {
    const { streamChat } = await import('../services/llm.js');
    expect(streamChat).toBeDefined();
    expect(typeof streamChat).toBe('function');
  });

  describe('Tool Output Truncation Safeguard', () => {
    it('should truncate tool output exceeding 10000 characters', async () => {
      // Mock 'ai' to capture generateText arguments
      const ai = await import('ai');
      vi.mocked(ai.generateText).mockResolvedValue({ text: 'mock text' } as any);
      
      vi.mocked(mcpService.getToolsForLLM).mockResolvedValue([{ name: 'test_tool', description: 'desc', inputSchema: {} }]);
      
      // Return a string larger than 10k chars
      const massiveOutput = 'A'.repeat(15000);
      vi.mocked(mcpService.executeTool).mockResolvedValue(massiveOutput);
      
      const { chat } = await import('../services/llm.js');
      await chat({ messages: [], config: { provider: 'openai', model: 'test' } });
      
      // Capture the tools argument passed to generateText
      const generateTextArgs = vi.mocked(ai.generateText).mock.calls[0][0];
      const tools = generateTextArgs.tools as any;
      expect(tools).toBeDefined();
      expect(tools.test_tool).toBeDefined();
      
      // Execute the tool wrapper manually
      const result = await tools.test_tool.execute({});
      
      // Verify truncation
      expect(result.length).toBeLessThan(massiveOutput.length);
      expect(result).toContain('... [OUTPUT TRUNCATED');
      expect(result.length).toBeGreaterThan(10000); 
    });

    it('should not truncate short tool outputs', async () => {
      const ai = await import('ai');
      vi.mocked(ai.generateText).mockResolvedValue({ text: 'mock text' } as any);
      
      vi.mocked(mcpService.getToolsForLLM).mockResolvedValue([{ name: 'test_tool', description: 'desc', inputSchema: {} }]);
      
      const shortOutput = 'Short response';
      vi.mocked(mcpService.executeTool).mockResolvedValue(shortOutput);
      
      const { chat } = await import('../services/llm.js');
      await chat({ messages: [], config: { provider: 'openai', model: 'test' } });
      
      const generateTextArgs = vi.mocked(ai.generateText).mock.calls[0][0];
      const tools = generateTextArgs.tools as any;
      
      const result = await tools.test_tool.execute({});
      
      expect(result).toBe(shortOutput);
    });
  });
});