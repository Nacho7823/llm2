import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Message } from 'shared/types';
import { mcpService } from '../services/MCPService.js';

const generateTextMock = vi.fn();
const streamTextMock = vi.fn();
const providerFactoryMock = vi.fn(() => 'mock-model');

vi.mock('ai', () => ({
  generateText: generateTextMock,
  streamText: streamTextMock,
  jsonSchema: vi.fn((schema) => schema),
  tool: vi.fn((definition) => definition),
  stepCountIs: vi.fn((count) => ({ type: 'step-count', count }))
}));

vi.mock('@ai-sdk/openai-compatible', () => ({
  createOpenAICompatible: vi.fn(() => providerFactoryMock)
}));

vi.mock('../config.js', () => ({
  getConfig: vi.fn(() => ({
    llm: {
      provider: 'openai',
      model: 'gpt-5-mini',
      apiKey: 'test-key',
      baseUrl: 'http://localhost:8080/'
    },
    mcp: {
      servers: {}
    }
  })),
  resolveApiKey: vi.fn(() => 'test-key'),
  resolveBaseUrl: vi.fn(() => 'http://localhost:8080/')
}));

vi.mock('../services/MCPService.js', () => ({
  mcpService: {
    getToolsForLLM: vi.fn(),
    executeTool: vi.fn()
  }
}));

describe('llm tool loop integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mcpService.getToolsForLLM).mockResolvedValue([
      {
        name: 'memory_read_graph',
        description: 'Read the graph',
        inputSchema: {
          type: 'object',
          properties: {},
          additionalProperties: false
        }
      }
    ]);
    generateTextMock.mockResolvedValue({ text: 'final answer' });
    streamTextMock.mockReturnValue({
      textStream: (async function* () {
        yield 'streamed answer';
      })(),
      toolCalls: Promise.resolve([])
    });
  });

  it('passes executable tools to generateText and lets the SDK handle multi-step tool use', async () => {
    const { chat } = await import('../services/llm.js');

    const messages: Message[] = [
      { id: '1', role: 'user', content: 'Usa memory para leer el grafo', timestamp: Date.now() }
    ];

    await chat({ messages, config: { provider: 'openai', model: 'gpt-5-mini' } });

    expect(generateTextMock).toHaveBeenCalledTimes(1);

    const call = generateTextMock.mock.calls[0]?.[0];
    expect(call?.stopWhen).toBeDefined();
    expect(call?.tools?.memory_read_graph?.execute).toBeTypeOf('function');

    await call.tools.memory_read_graph.execute({});
    expect(mcpService.executeTool).toHaveBeenCalledWith('memory_read_graph', {});
  });

  it('passes executable tools to streamText too', async () => {
    const { streamChat } = await import('../services/llm.js');

    const messages: Message[] = [
      { id: '1', role: 'user', content: 'Usa memory para leer el grafo', timestamp: Date.now() }
    ];

    await streamChat(
      { messages, config: { provider: 'openai', model: 'gpt-5-mini' } },
      () => {}
    );

    expect(streamTextMock).toHaveBeenCalledTimes(1);

    const call = streamTextMock.mock.calls[0]?.[0];
    expect(call?.stopWhen).toBeDefined();
    expect(call?.tools?.memory_read_graph?.execute).toBeTypeOf('function');

    await call.tools.memory_read_graph.execute({});
    expect(mcpService.executeTool).toHaveBeenCalledWith('memory_read_graph', {});
  });
});
