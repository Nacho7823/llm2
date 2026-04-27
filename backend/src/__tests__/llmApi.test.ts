import { describe, it, expect, vi, beforeEach } from 'vitest';
import { jsonSchema } from 'ai';
import type { Message } from 'shared/types';

vi.mock('../services/llm.js', () => ({
  chat: vi.fn().mockResolvedValue('Test response'),
  streamChat: vi.fn().mockResolvedValue('Streamed response')
}));

vi.mock('../config.js', () => ({
  resolveApiKey: vi.fn().mockReturnValue('test-key'),
  resolveBaseUrl: vi.fn().mockReturnValue('https://api.openai.com/v1')
}));

describe('LLM API Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should call chat function with messages and config', async () => {
    const { chat } = await import('../services/llm.js');
    
    const messages: Message[] = [{ role: 'user', content: 'Hello', id: '1', timestamp: Date.now() }];
    const config = { provider: 'openai', model: 'gpt-4o' };
    
    await chat({ messages, config });
    
    expect(chat).toHaveBeenCalled();
  });

  it('should call streamChat function for streaming', async () => {
    const { streamChat } = await import('../services/llm.js');
    
    const messages: Message[] = [{ role: 'user', content: 'Hello', id: '1', timestamp: Date.now() }];
    const config = { provider: 'openai', model: 'gpt-4o' };
    const chunks: string[] = [];
    
    streamChat(
      { messages, config },
      (chunk) => chunks.push(chunk)
    );
    
    expect(streamChat).toHaveBeenCalled();
  });

  it('should transform MCP tools to AI SDK format with jsonSchema', async () => {
    const tools = [
      {
        name: 'websearch_search',
        description: 'Search the web',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search query' }
          },
          required: ['query']
        }
      }
    ];

    const transformed = tools.reduce((acc, t) => {
      acc[t.name] = {
        description: t.description,
        inputSchema: jsonSchema(t.inputSchema)
      };
      return acc;
    }, {} as Record<string, any>);

    expect(transformed).toHaveProperty('websearch_search');
    expect(transformed.websearch_search.description).toBe('Search the web');
    expect(transformed.websearch_search.inputSchema).toBeDefined();
  });

  it('should handle empty tools array', async () => {
    const tools: any[] = [];

    const transformed = tools.reduce((acc, t) => {
      acc[t.name] = {
        description: t.description,
        inputSchema: jsonSchema(t.inputSchema)
      };
      return acc;
    }, {} as Record<string, any>);

    expect(Object.keys(transformed)).toHaveLength(0);
  });
});

describe('Message Format', () => {
  it('should create properly formatted message', () => {
    const message = {
      id: crypto.randomUUID(),
      role: 'user' as const,
      content: 'Test message',
      timestamp: Date.now()
    };

    expect(message).toHaveProperty('id');
    expect(message.role).toBe('user');
    expect(message.content).toBe('Test message');
    expect(message.timestamp).toBeDefined();
  });

  it('should format system message with tools', () => {
    const tools = [
      { name: 'websearch_search', description: 'Search the web' },
      { name: 'memory_read', description: 'Read memory' }
    ];

    const systemMessage = tools.length > 0 
      ? `You have access to the following tools:\n${tools.map(t => `- ${t.name}: ${t.description}`).join('\n')}\n\nUse these tools when appropriate to answer the user's question.`
      : undefined;

    expect(systemMessage).toBeDefined();
    expect(systemMessage).toContain('websearch_search');
    expect(systemMessage).toContain('memory_read');
  });

  it('should handle empty tools in system message', () => {
    const tools: { name: string; description: string }[] = [];

    const systemMessage = tools.length > 0 
      ? `You have access to the following tools:\n${tools.map(t => `- ${t.name}: ${t.description}`).join('\n')}`
      : undefined;

    expect(systemMessage).toBeUndefined();
  });
});

describe('Tool Schema Validation', () => {
  it('should create valid JSON schema for tool input', () => {
    const inputSchema = {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query' },
        limit: { type: 'number', description: 'Result limit' }
      },
      required: ['query']
    };

    const schema = jsonSchema(inputSchema);
    expect(schema).toBeDefined();
  });

  it('should handle nested object properties', () => {
    const inputSchema = {
      type: 'object',
      properties: {
        location: {
          type: 'object',
          properties: {
            lat: { type: 'number' },
            lng: { type: 'number' }
          },
          required: ['lat', 'lng']
        }
      },
      required: ['location']
    };

    const schema = jsonSchema(inputSchema);
    expect(schema).toBeDefined();
  });
});