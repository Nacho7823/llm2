import type { FastifyInstance } from 'fastify';
import type { MCPServer, MCPConfig } from '../config.js';
import { getConfig, updateConfigApp } from '../config.js';

export interface MCPServerInput {
  type: 'remote' | 'local';
  name: string;
  url?: string;
  command?: string[];
  headers?: Record<string, string>;
  enabled?: boolean;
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
          ...server.headers
        };
        
        const response = await fetch(server.url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'tools/list',
            params: {}
          })
        });

        if (response.ok) {
          const data = await response.json();
          return { success: true, tools: data.result?.tools || [] };
        } else {
          return { success: false, error: `HTTP ${response.status}: ${response.statusText}` };
        }
      } else if (server.type === 'local' && server.command) {
        return { success: true, message: 'Local server test not implemented yet' };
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

export default { registerMCPApi, getMCPServers, getEnabledMCPServers };