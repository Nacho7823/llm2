import type { FastifyInstance } from 'fastify';
import type { MCPServer } from '../config.js';
import { getConfig, updateConfigApp } from '../config.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export interface MCPServerInput {
  type: 'remote' | 'local';
  name: string;
  url?: string;
  command?: string[];
  headers?: Record<string, string>;
  enabled?: boolean;
}

interface LocalMCPClientState {
  client: Client;
  transport: StdioClientTransport;
  commandKey: string;
}

const localClients = new Map<string, LocalMCPClientState>();

function getLocalCommandKey(command: string[]): string {
  return command.join('\u0000');
}

async function closeLocalClient(serverId: string): Promise<void> {
  const existing = localClients.get(serverId);
  if (!existing) return;

  localClients.delete(serverId);

  try {
    await existing.client.close();
  } catch {
    // Ignore cleanup errors
  }
}

async function getLocalClient(serverId: string, command: string[]): Promise<LocalMCPClientState> {
  const commandKey = getLocalCommandKey(command);
  const existing = localClients.get(serverId);

  if (existing && existing.commandKey === commandKey) {
    return existing;
  }

  if (existing) {
    await closeLocalClient(serverId);
  }

  console.log(`[MCP Local ${serverId}] Starting via SDK: ${command.join(' ')}`);

  const env = Object.fromEntries(
    Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined)
  );

  const transport = new StdioClientTransport({
    command: command[0],
    args: command.slice(1),
    env
  });
  const client = new Client({ name: 'modlm', version: '1.0.0' }, { capabilities: {} });

  try {
    await client.connect(transport);
  } catch (error) {
    try {
      await client.close();
    } catch {
      // Ignore cleanup errors
    }
    throw error;
  }

  const state: LocalMCPClientState = { client, transport, commandKey };
  localClients.set(serverId, state);
  return state;
}

async function listToolsLocal(serverId: string, command: string[]): Promise<unknown[]> {
  console.log(`[MCP] listToolsLocal called for server: ${serverId}`);

  try {
    const { client } = await getLocalClient(serverId, command);
    console.log(`[MCP] Listing tools from local server via SDK: ${serverId}`);
    const result = await client.listTools();
    console.log(`[MCP] tools/list result:`, result);
    return result?.tools || [];
  } catch (error) {
    console.error(`[MCP] listToolsLocal error for ${serverId}:`, error);
    await closeLocalClient(serverId);
    return [];
  }
}

async function callToolLocal(serverId: string, command: string[], toolName: string, args: object): Promise<unknown> {
  try {
    const { client } = await getLocalClient(serverId, command);
    const result = await client.callTool({ name: toolName, arguments: args as Record<string, unknown> });
    return result;
  } catch (error) {
    await closeLocalClient(serverId);
    const { client } = await getLocalClient(serverId, command);
    return client.callTool({ name: toolName, arguments: args as Record<string, unknown> });
  }
}

export function registerMCPApi(fastify: FastifyInstance): void {
  fastify.get('/api/mcp', async () => {
    const config = getConfig();
    return { servers: config.mcp.servers };
  });

  fastify.post<{ Body: MCPServerInput }>('/api/mcp', async (request) => {
    const { type, name, url, command, headers, enabled = true } = request.body;
    const config = getConfig();
    const id = name.toLowerCase().replace(/\s+/g, '-');
    
    const server: MCPServer = {
      type,
      name,
      url,
      command,
      headers,
      enabled
    };

    config.mcp.servers[id] = server;
    updateConfigApp({ mcp: config.mcp });

    return { id, ...server };
  });

  fastify.put<{ Params: { id: string }; Body: Partial<MCPServerInput> }>('/api/mcp/:id', async (request, reply) => {
    const { id } = request.params;
    const updates = request.body;
    const config = getConfig();

    if (!config.mcp.servers[id]) {
      reply.status(404);
      return { error: `Server ${id} not found` };
    }

    config.mcp.servers[id] = { ...config.mcp.servers[id], ...updates };
    updateConfigApp({ mcp: config.mcp });

    return { id, ...config.mcp.servers[id] };
  });

  fastify.delete<{ Params: { id: string } }>('/api/mcp/:id', async (request, reply) => {
    const { id } = request.params;
    const config = getConfig();

    if (!config.mcp.servers[id]) {
      reply.status(404);
      return { error: `Server ${id} not found` };
    }

    // Kill local process if running
    await closeLocalClient(id);

    delete config.mcp.servers[id];
    updateConfigApp({ mcp: config.mcp });

    return { success: true };
  });

  fastify.post<{ Params: { id: string } }>('/api/mcp/:id/test', async (request, reply) => {
    const { id } = request.params;
    const config = getConfig();
    const server = config.mcp.servers[id];

    if (!server) {
      reply.status(404);
      return { error: `Server ${id} not found` };
    }

    try {
      if (server.type === 'remote' && server.url) {
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
          'Cache-Control': 'no-cache',
          ...server.headers
        };

        const initResponse = await fetch(server.url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
              protocolVersion: '2025-11-25',
              capabilities: {},
              clientInfo: { name: 'modlm', version: '1.0.0' }
            }
          })
        });

        if (!initResponse.ok) {
          return { success: false, error: `Initialize failed: HTTP ${initResponse.status}` };
        }

        const response = await fetch(server.url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 2,
            method: 'tools/list',
            params: {}
          })
        });

        if (response.status === 406) {
          return { success: false, error: 'Server does not support this endpoint' };
        }

        if (response.ok) {
          const contentType = response.headers.get('content-type') || '';
          const text = await response.text();

          let data: Record<string, unknown> | null = null;

          if (contentType.includes('text/event-stream')) {
            const lines = text.split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  data = JSON.parse(line.slice(6));
                  if (data && 'result' in data) break;
                } catch {
                  continue;
                }
              }
            }
          } else {
            try {
              data = JSON.parse(text);
            } catch {
              return { success: false, error: 'Failed to parse response' };
            }
          }

          const tools = (data?.result as Record<string, unknown>)?.tools as unknown[] | undefined;
          return { success: true, tools: tools || [] };
        }

        return { success: false, error: `HTTP ${response.status}` };
      }

      if (server.type === 'local' && server.command) {
        const tools = await listToolsLocal(id, server.command);
        return { success: true, tools };
      }

      return { success: false, error: 'Invalid server configuration' };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Connection failed' };
    }
  });
}

export function getMCPServers(): Record<string, MCPServer> {
  return getConfig().mcp.servers;
}

export function getEnabledMCPServers(): MCPServer[] {
  const servers = getConfig().mcp.servers;
  return Object.entries(servers)
    .filter(([_, server]) => server.enabled)
    .map(([id, server]) => ({ id, ...server })) as MCPServer[];
}

export async function getMCPToolsForLLM(): Promise<Array<{
  name: string;
  description: string;
  inputSchema: object;
}>> {
  const servers = getConfig().mcp.servers;
  console.log('[MCP] getMCPToolsForLLM - config.mcp.servers:', JSON.stringify(servers, null, 2));
  const allTools: Array<{ name: string; description: string; inputSchema: object }> = [];

  for (const [id, server] of Object.entries(servers)) {
    console.log(`[MCP] Processing server: ${id}`, { type: server.type, enabled: server.enabled, name: server.name });
    if (!server.enabled) {
      console.log(`[MCP] Skipping disabled server: ${id}`);
      continue;
    }

    try {
      if (server.type === 'remote' && server.url) {
        console.log(`[MCP] Connecting to remote server: ${server.url}`);
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
          'Cache-Control': 'no-cache',
          ...server.headers
        };

        // Step 1: Initialize handshake
        console.log(`[MCP] Sending initialize to ${server.url}`);
        const initResponse = await fetch(server.url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
              protocolVersion: '2025-11-25',
              capabilities: {},
              clientInfo: { name: 'modlm', version: '1.0.0' }
            }
          })
        });

        console.log(`[MCP] Initialize response status: ${initResponse.status}, ok: ${initResponse.ok}`);

        if (!initResponse.ok) {
          console.log(`[MCP] Initialize failed with status: ${initResponse.status}, trying tools/list anyway`);
          // Some servers may not require initialize, try tools/list anyway
        } else {
          const initText = await initResponse.text();
          console.log(`[MCP] Initialize response: ${initText.slice(0, 500)}`);
        }

        // Step 2: Send initialized notification
        // Note: SSE connections can't send notifications easily, so we skip this for remote
        // The server should understand we're initialized after the initialize response

        // Step 3: List tools
        console.log(`[MCP] Sending tools/list to ${server.url}`);
        const toolsResponse = await fetch(server.url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 2,
            method: 'tools/list',
            params: {}
          })
        });

        console.log(`[MCP] Tools list response status: ${toolsResponse.status}, ok: ${toolsResponse.ok}`);

        if (toolsResponse.ok) {
          const contentType = toolsResponse.headers.get('content-type') || '';
          const text = await toolsResponse.text();

          console.log(`[MCP] Tools response content-type: ${contentType}, text length: ${text.length}`);

          let data: Record<string, unknown> | null = null;

          if (contentType.includes('text/event-stream')) {
            const lines = text.split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  data = JSON.parse(line.slice(6));
                  if (data && 'result' in data) break;
                } catch {
                  continue;
                }
              }
            }
          } else {
            try {
              data = JSON.parse(text);
            } catch {
              console.log('[MCP] Failed to parse tools response');
              data = null;
            }
          }

          if (!data) {
            console.log('[MCP] No valid data parsed from tools/list');
          } else {
            console.log('[MCP] Tools list parsed data:', JSON.stringify(data, null, 2));

            const tools = (data?.result as Record<string, unknown>)?.tools as Array<Record<string, unknown>> | undefined;
            console.log(`[MCP] Tools from remote: ${tools?.length || 0}`);

            if (tools) {
              for (const tool of tools) {
                allTools.push({
                  name: `${id}_${String(tool.name)}`,
                  description: String(tool.description || tool.name),
                  inputSchema: (tool.inputSchema as object) || {}
                });
              }
            }
          }
        } else {
          console.log(`[MCP] Tools list failed with status: ${toolsResponse.status}`);
        }

      } else if (server.type === 'local' && server.command) {
        console.log(`[MCP] Starting local process for server: ${id}, command: ${server.command.join(' ')}`);
        const tools = await listToolsLocal(id, server.command) as Array<Record<string, unknown>>;
        console.log(`[MCP] Tools from local (${id}): ${tools?.length || 0}`, tools);
        
        for (const tool of tools) {
          allTools.push({
            name: `${id}_${String(tool.name)}`,
            description: String(tool.description || tool.name),
            inputSchema: (tool.inputSchema as object) || {}
          });
        }
      }
    } catch (error) {
      console.error(`[MCP] Failed to get tools from ${server.name}:`, error);
    }
  }

  console.log('[MCP] getMCPToolsForLLM returning tools:', allTools.length, allTools);
  return allTools;
}

export async function executeMCPTool(toolName: string, args: Record<string, unknown>): Promise<unknown> {
  console.log(`[MCP] executeMCPTool called: ${toolName}`, args);
  const [serverId, ...toolNameParts] = toolName.split('_');
  const actualToolName = toolNameParts.join('_');

  console.log(`[MCP] Parsed serverId: ${serverId}, actualToolName: ${actualToolName}`);

  const servers = getConfig().mcp.servers;
  const server = servers[serverId];

  if (!server) {
    return { error: 'Server not found' };
  }

  try {
    if (server.type === 'remote' && server.url) {
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
        ...server.headers
      };

      const response = await fetch(server.url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: actualToolName, arguments: args }
        })
      });

      if (response.ok) {
        const contentType = response.headers.get('content-type') || '';
        const text = await response.text();

        if (contentType.includes('text/event-stream')) {
          const lines = text.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data?.result?.content) {
                  return data.result;
                }
              } catch {
                continue;
              }
            }
          }
        } else {
          const data = await response.json();
          return data.result;
        }
      }

      return { error: `HTTP ${response.status}` };
    }

    if (server.type === 'local' && server.command) {
      const result = await callToolLocal(serverId, server.command, actualToolName, args);
      return result;
    }

    return { error: 'Invalid server type' };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Tool execution failed' };
  }
}

export default { registerMCPApi, getMCPServers, getEnabledMCPServers, getMCPToolsForLLM, executeMCPTool };
