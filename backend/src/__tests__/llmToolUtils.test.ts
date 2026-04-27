import { describe, it, expect, vi } from 'vitest';
import { createSDKTool, executeTool } from '../utils/llmTools.js';

vi.mock('../apis/mcpApi.js', () => ({
  executeMCPTool: vi.fn()
}));

describe('LLM Tool Utils', () => {
  it('should create an SDK compatible tool object', () => {
    const schema = { type: 'object', properties: { q: { type: 'string' } } };
    const tool = createSDKTool('Test Tool', schema);
    
    expect(tool.description).toBe('Test Tool');
    expect(tool.parameters).toBeDefined();
    expect(tool.execute).toBeUndefined();
  });

  it('should execute tool and handle truncation', async () => {
    const { executeMCPTool } = await import('../apis/mcpApi.js');
    const longString = 'a'.repeat(20000);
    vi.mocked(executeMCPTool).mockResolvedValue(longString);

    const result = await executeTool('test_tool', {});

    expect(result).toContain('[OUTPUT TRUNCATED]');
    expect(result.length).toBeLessThan(20000);
  });

  it('should handle tool execution errors', async () => {
    const { executeMCPTool } = await import('../apis/mcpApi.js');
    vi.mocked(executeMCPTool).mockRejectedValue(new Error('MCP Fail'));

    const result = await executeTool('fail_tool', {});

    expect(result).toHaveProperty('error', 'MCP Fail');
  });
});
