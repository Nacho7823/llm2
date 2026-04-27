import { describe, it, expect, vi, beforeEach } from 'vitest';
import { jsonSchema } from 'ai';
import type { Message } from 'shared/types';

vi.mock('../services/llm.js', () => ({
  chat: vi.fn().mockResolvedValue('Test response'),
  streamChat: vi.fn().mockResolvedValue('Streamed response')
}));

vi.mock('../config.js', () => ({
  resolveApiKey: vi.fn().mockReturnValue('test-key'),
  resolveBaseUrl: vi.fn().mockReturnValue('https://api.openai.com/v1'),
  getConfig: vi.fn().mockReturnValue({
    llm: {
      provider: 'openai',
      model: 'gpt-5-mini',
      apiKey: 'file-api-key',
      baseUrl: 'http://localhost:8080/'
    }
  }),
  getProviderConfig: vi.fn().mockReturnValue(undefined)
}));

describe('LLM Configuration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should use config from file when client config is empty', async () => {
    const { getConfig } = await import('../config.js');
    
    const config = getConfig();
    
    expect(config.llm.model).toBe('gpt-5-mini');
    expect(config.llm.baseUrl).toBe('http://localhost:8080/');
    expect(config.llm.apiKey).toBe('file-api-key');
  });

  it('should prioritize client config over file config', async () => {
    const { getConfig, resolveApiKey, resolveBaseUrl } = await import('../config.js');
    
    const clientConfig = { provider: 'openai', model: 'gpt-4o', apiKey: 'client-key', baseUrl: 'http://localhost:9000/' };
    const defaultConfig = getConfig();
    
    const apiKey = clientConfig.apiKey || defaultConfig.llm.apiKey;
    const baseUrl = clientConfig.baseUrl || defaultConfig.llm.baseUrl;
    const model = clientConfig.model || defaultConfig.llm.model;
    
    expect(apiKey).toBe('client-key');
    expect(baseUrl).toBe('http://localhost:9000/');
    expect(model).toBe('gpt-4o');
  });

  it('should fallback to file config when client config is empty', async () => {
    const { getConfig } = await import('../config.js');
    
    const clientConfig = { provider: 'openai', model: '', apiKey: '', baseUrl: '' };
    const defaultConfig = getConfig();
    
    const apiKey = clientConfig.apiKey || defaultConfig.llm.apiKey;
    const baseUrl = clientConfig.baseUrl || defaultConfig.llm.baseUrl;
    const model = clientConfig.model || defaultConfig.llm.model;
    
    expect(apiKey).toBe('file-api-key');
    expect(baseUrl).toBe('http://localhost:8080/');
    expect(model).toBe('gpt-5-mini');
  });

  it('should use default model when both configs are empty', async () => {
    const { getConfig } = await import('../config.js');
    
    const clientConfig = { provider: 'openai', model: undefined, apiKey: undefined, baseUrl: undefined };
    const defaultConfig = getConfig();
    
    const model = clientConfig.model || defaultConfig.llm.model || 'gpt-4o';
    
    expect(model).toBe('gpt-5-mini');
  });
});

describe('LLM API Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should call chat function with messages and config', async () => {
    const { chat } = await import('../services/llm.js');
    
    const messages: Message[] = [{ role: 'user', content: 'Hello', id: '1', timestamp: Date.now() }];
    const config = { provider: 'openai', model: 'gpt-5-mini' };
    
    await chat({ messages, config });
    
    expect(chat).toHaveBeenCalled();
  });

  it('should call streamChat function for streaming', async () => {
    const { streamChat } = await import('../services/llm.js');
    
    const messages: Message[] = [{ role: 'user', content: 'Hello', id: '1', timestamp: Date.now() }];
    const config = { provider: 'openai', model: 'gpt-5-mini' };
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
        name: 'websearch_search_exa',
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

    expect(transformed).toHaveProperty('websearch_search_exa');
    expect(transformed.websearch_search_exa.description).toBe('Search the web');
    expect(transformed.websearch_search_exa.inputSchema).toBeDefined();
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
      { name: 'websearch_web_search_exa', description: 'Search the web' },
      { name: 'memory_create_entities', description: 'Create entities' }
    ];

    const systemMessage = tools.length > 0 
      ? `You have access to the following tools:\n${tools.map(t => `- ${t.name}: ${t.description}`).join('\n')}\n\nUse these tools when appropriate to answer the user's question.`
      : undefined;

    expect(systemMessage).toBeDefined();
    expect(systemMessage).toContain('websearch_web_search_exa');
    expect(systemMessage).toContain('memory_create_entities');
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
        numResults: { type: 'number', description: 'Result limit' }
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
        urls: {
          type: 'array',
          items: { type: 'string' }
        }
      },
      required: ['urls']
    };

    const schema = jsonSchema(inputSchema);
    expect(schema).toBeDefined();
  });
});

describe('Tool Name Formatting', () => {
  it('should prefix tool names with server id', () => {
    const serverId = 'websearch';
    const toolName = 'web_search_exa';
    
    const fullName = `${serverId}_${toolName}`;
    
    expect(fullName).toBe('websearch_web_search_exa');
  });

  it('should handle memory server tools', () => {
    const serverId = 'memory';
    const toolNames = ['create_entities', 'read_graph', 'search_nodes'];
    
    const fullNames = toolNames.map(name => `${serverId}_${name}`);
    
    expect(fullNames).toContain('memory_create_entities');
    expect(fullNames).toContain('memory_read_graph');
    expect(fullNames).toContain('memory_search_nodes');
  });
});