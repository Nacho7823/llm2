import type { FastifyInstance } from 'fastify';
import type { MCPServer, MCPServerInput } from '../../../shared/types/index.js';
import { getConfig, updateConfigApp } from '../config.js';
import { mcpService } from '../services/MCPService.js';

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
      // For testing, we just use the service to get tools. 
      // If it returns tools, it's working.
      const allTools = await mcpService.getToolsForLLM();
      const serverTools = allTools.filter(t => t.name.startsWith(`${id}_`));
      
      return { 
        success: true, 
        tools: serverTools.map(t => ({
          name: t.name.replace(`${id}_`, ''),
          description: t.description,
          inputSchema: t.inputSchema
        }))
      };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Connection failed' };
    }
  });

  fastify.post('/api/mcp/restart', async () => {
    try {
      await mcpService.closeAll();
      return { success: true, message: 'MCP servers restarted' };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to restart MCP servers' 
      };
    }
  });
}

// These are kept for compatibility with other internal modules if needed
export function getMCPServers(): Record<string, MCPServer> {
  return getConfig().mcp.servers;
}

export function getEnabledMCPServers(): MCPServer[] {
  const servers = getConfig().mcp.servers;
  return Object.entries(servers)
    .filter(([_, server]) => server.enabled)
    .map(([id, server]) => ({ id, ...server })) as MCPServer[];
}

export async function getMCPToolsForLLM() {
  return mcpService.getToolsForLLM();
}

export async function executeMCPTool(toolName: string, args: Record<string, unknown>) {
  return mcpService.executeTool(toolName, args);
}

export default { registerMCPApi, getMCPServers, getEnabledMCPServers, getMCPToolsForLLM, executeMCPTool };
