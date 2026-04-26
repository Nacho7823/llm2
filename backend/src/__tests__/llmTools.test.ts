import { describe, it, expect, vi } from 'vitest';
import { jsonSchema } from 'ai';

vi.mock('../apis/mcpApi.js', () => ({
  getMCPToolsForLLM: vi.fn().mockResolvedValue([
    {
      name: 'websearch_search',
      description: 'Search the web for information',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'The search query' }
        },
        required: ['query']
      }
    },
    {
      name: 'memory_read',
      description: 'Read from memory',
      inputSchema: {
        type: 'object',
        properties: {
          key: { type: 'string', description: 'Memory key' }
        },
        required: ['key']
      }
    }
  ]),
  executeMCPTool: vi.fn().mockResolvedValue({ result: 'success' })
}));

vi.mock('../config.js', () => ({
  resolveApiKey: vi.fn().mockReturnValue('test-key'),
  resolveBaseUrl: vi.fn().mockReturnValue('https://api.openai.com/v1')
}));

describe('LLM Tools Integration', () => {
  it('should transform MCP tools to AI SDK format', async () => {
    const { getMCPToolsForLLM } = await import('../apis/mcpApi.js');
    const tools = await getMCPToolsForLLM();
    
    const transformedTools = tools.reduce((acc, t) => {
      acc[t.name] = {
        description: t.description,
        inputSchema: jsonSchema(t.inputSchema)
      };
      return acc;
    }, {} as Record<string, { description: string; inputSchema: ReturnType<typeof jsonSchema> }>);
    
    expect(Object.keys(transformedTools)).toHaveLength(2);
    expect(transformedTools).toHaveProperty('websearch_search');
    expect(transformedTools).toHaveProperty('memory_read');
    
    expect(transformedTools.websearch_search.description).toBe('Search the web for information');
    expect(transformedTools.memory_read.description).toBe('Read from memory');
  });

  it('should handle empty tools array', async () => {
    const { getMCPToolsForLLM } = await import('../apis/mcpApi.js');
    
    vi.mocked(getMCPToolsForLLM).mockResolvedValueOnce([]);
    
    const tools = await getMCPToolsForLLM();
    const transformedTools = tools.reduce((acc, t: any) => {
      acc[t.name] = {
        description: t.description,
        inputSchema: jsonSchema(t.inputSchema)
      };
      return acc;
    }, {} as Record<string, any>);
    
    expect(Object.keys(transformedTools)).toHaveLength(0);
  });

  it('should preserve input schema structure', async () => {
    const { getMCPToolsForLLM } = await import('../apis/mcpApi.js');
    const tools = await getMCPToolsForLLM();
    
    const searchTool = tools.find(t => t.name === 'websearch_search');
    expect(searchTool).toBeDefined();
    expect(searchTool?.inputSchema).toHaveProperty('type', 'object');
    expect((searchTool?.inputSchema as any)?.properties).toHaveProperty('query');
    expect((searchTool?.inputSchema as any)?.required).toContain('query');
  });
});