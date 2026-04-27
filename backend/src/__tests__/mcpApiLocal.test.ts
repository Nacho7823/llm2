import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mcpService } from '../services/MCPService.js';

const clientConnectMock = vi.fn();
const clientListToolsMock = vi.fn();
const clientCallToolMock = vi.fn();
const clientCloseMock = vi.fn();
const clientConstructorMock = vi.fn(() => ({
  connect: clientConnectMock,
  listTools: clientListToolsMock,
  callTool: clientCallToolMock,
  close: clientCloseMock
}));
const transportConstructorMock = vi.fn();

vi.mock('@modelcontextprotocol/sdk/client/index.js', () => ({
  Client: clientConstructorMock
}));

vi.mock('@modelcontextprotocol/sdk/client/stdio.js', () => ({
  StdioClientTransport: transportConstructorMock
}));

vi.mock('../config.js', () => ({
  getConfig: vi.fn(() => ({
    mcp: {
      servers: {
        memory: {
          type: 'local',
          name: 'memory',
          command: ['npx', '-y', '@modelcontextprotocol/server-memory'],
          enabled: true
        }
      }
    }
  })),
  updateConfigApp: vi.fn()
}));

describe('local MCP integration via Service', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    // Reset service state
    await mcpService.closeAll();
    
    clientConnectMock.mockResolvedValue(undefined);
    clientListToolsMock.mockResolvedValue({
      tools: [
        {
          name: 'read_graph',
          description: 'Read graph',
          inputSchema: { type: 'object', properties: {} }
        }
      ]
    });
    clientCallToolMock.mockResolvedValue({
      content: [{ type: 'text', text: 'graph data' }]
    });
  });

  it('uses the official MCP stdio client via MCPService', async () => {
    const tools = await mcpService.getToolsForLLM();

    expect(transportConstructorMock).toHaveBeenCalledWith(expect.objectContaining({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-memory']
    }));
    expect(clientConstructorMock).toHaveBeenCalled();
    expect(clientConnectMock).toHaveBeenCalledTimes(1);
    expect(clientListToolsMock).toHaveBeenCalledTimes(1);
    expect(tools).toEqual([
      {
        name: 'memory_read_graph',
        description: 'Read graph',
        inputSchema: { type: 'object', properties: {} }
      }
    ]);
  });

  it('reuses the MCP client instance in MCPService to execute tools', async () => {
    // First call to initialize
    await mcpService.getToolsForLLM();
    
    // Second call should reuse
    const result = await mcpService.executeTool('memory_read_graph', {});

    expect(clientCallToolMock).toHaveBeenCalledWith({
      name: 'read_graph',
      arguments: {}
    });
    expect(result).toEqual({
      content: [{ type: 'text', text: 'graph data' }]
    });
    
    // Should NOT have re-connected
    expect(clientConnectMock).toHaveBeenCalledTimes(1);
  });
});
