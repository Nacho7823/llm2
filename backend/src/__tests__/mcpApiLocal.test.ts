import { beforeEach, describe, expect, it, vi } from 'vitest';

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
const spawnMock = vi.fn();

vi.mock('@modelcontextprotocol/sdk/client/index.js', () => ({
  Client: clientConstructorMock
}));

vi.mock('@modelcontextprotocol/sdk/client/stdio.js', () => ({
  StdioClientTransport: transportConstructorMock
}));

vi.mock('child_process', () => ({
  spawn: spawnMock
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

describe('local MCP integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it('uses the official MCP stdio client for local tools instead of spawning its own JSON-RPC loop', async () => {
    const { getMCPToolsForLLM } = await import('../apis/mcpApi.js');

    const tools = await getMCPToolsForLLM();

    expect(transportConstructorMock).toHaveBeenCalledWith(expect.objectContaining({
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-memory']
    }));
    expect(clientConstructorMock).toHaveBeenCalled();
    expect(clientConnectMock).toHaveBeenCalledTimes(1);
    expect(clientListToolsMock).toHaveBeenCalledTimes(1);
    expect(spawnMock).not.toHaveBeenCalled();
    expect(tools).toEqual([
      {
        name: 'memory_read_graph',
        description: 'Read graph',
        inputSchema: { type: 'object', properties: {} }
      }
    ]);
  });

  it('reuses the MCP client to execute local tools', async () => {
    const { executeMCPTool } = await import('../apis/mcpApi.js');

    const result = await executeMCPTool('memory_read_graph', {});

    expect(clientCallToolMock).toHaveBeenCalledWith({
      name: 'read_graph',
      arguments: {}
    });
    expect(result).toEqual({
      content: [{ type: 'text', text: 'graph data' }]
    });
  });
});
