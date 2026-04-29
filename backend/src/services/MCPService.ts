import { MCPServer } from '../../../shared/types/index.js';
import { getConfig } from '../config.js';
import { mcpClientFactory, LocalMCPClientInstance, RemoteMCPInstance } from '../utils/MCPClientFactory.js';
import { parseMCPResponse } from '../utils/mcpUtils.js';


interface LocalState extends LocalMCPClientInstance {
  commandKey: string;
}

export class MCPService {
  private localClients = new Map<string, LocalState>();
  private remoteSessions = new Map<string, RemoteMCPInstance>();

  public async getToolsForLLM(): Promise<Array<{
    name: string;
    description: string;
    inputSchema: object;
  }>> {
    const servers = getConfig().mcp.servers;
    const allTools: Array<{ name: string; description: string; inputSchema: object }> = [];

    console.log('[MCPService] getToolsForLLM() called');
    console.log('[MCPService] Servers config:', JSON.stringify(Object.keys(servers)));

    for (const [id, server] of Object.entries(servers)) {
      if (!server.enabled) {
        console.log(`[MCPService] Server ${server.name} (${id}) is disabled, skipping`);
        continue;
      }

      try {
        if (server.type === 'remote' && server.url) {
          console.log(`[MCPService] Fetching tools from remote server: ${server.name} (${server.url})`);
          const session = await this.getRemoteSession(id, server);
          const response = await fetch(server.url, {
            method: 'POST',
            headers: session.headers,
            body: JSON.stringify({
              jsonrpc: '2.0',
              id: 2,
              method: 'tools/list',
              params: {}
            })
          });

          console.log(`[MCPService] Remote server ${server.name} response: ${response.status} ${response.statusText}`);

          if (toolsResponseOk(response)) {
            const tools = await parseToolsResponse(response, server.name);
            if (tools && tools.length > 0) {
              console.log(`[MCPService] Found ${tools.length} tools from ${server.name}`);
              for (const tool of tools) {
                allTools.push({
                  name: `${id}_${String(tool.name)}`,
                  description: String(tool.description || tool.name),
                  inputSchema: (tool.inputSchema as object) || {}
                });
              }
            } else {
              console.warn(`[MCPService] No tools returned from ${server.name}`);
            }
          }
        }
        else if (server.type === 'local' && server.command) {
          console.log(`[MCPService] Fetching tools from local server: ${server.name}`, server.command);
          const client = await this.getLocalClient(id, server.command);
          const result = await client.listTools();
          const tools = result?.tools || [];
          
          console.log(`[MCPService] Local server ${server.name} returned ${tools.length} tools`);

          for (const tool of tools) {
            allTools.push({
              name: `${id}_${String(tool.name)}`,
              description: String(tool.description || tool.name),
              inputSchema: (tool.inputSchema as object) || {}
            });
          }
        }
      } catch (error) {
        console.error(`[MCPService] Failed to get tools from ${server.name}:`, error);
      }
    }

    console.log(`[MCPService] Total tools for LLM: ${allTools.length}`, allTools.map(t => t.name));
    return allTools;
  }

  public async executeTool(toolName: string, args: Record<string, unknown>): Promise<unknown> {
    const [serverId, ...toolNameParts] = toolName.split('_');
    const actualToolName = toolNameParts.join('_');
    const servers = getConfig().mcp.servers;
    const server = servers[serverId];

    if (!server) throw new Error(`Server ${serverId} not found`);

    try {
      if (server.type === 'remote' && server.url) {
        const session = await this.getRemoteSession(serverId, server);
        const response = await fetch(server.url, {
          method: 'POST',
          headers: session.headers,
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'tools/call',
            params: { name: actualToolName, arguments: args }
          })
        });

        if (response.ok) {
          const data = await parseResponse(response);
          return data?.result;
        }
        throw new Error(`HTTP ${response.status}`);
      }

      if (server.type === 'local' && server.command) {
        const client = await this.getLocalClient(serverId, server.command);
        return await client.callTool({ name: actualToolName, arguments: args });
      }

      throw new Error('Invalid server type');
    } catch (error) {
      console.error(`[MCPService] Tool execution failed for ${toolName}:`, error);
      if (server.type === 'local') {
        this.closeLocalClient(serverId);
      }
      throw error;
    }
  }

  private async getLocalClient(serverId: string, command: string[]): Promise<any> {
    const config = getConfig();
    const openDir = config.openDirectory || process.cwd();

    console.log(`[MCPService] getLocalClient(${serverId})`);
    console.log(`[MCPService] openDirectory from config: ${config.openDirectory}`);
    console.log(`[MCPService] Using directory: ${openDir}`);
    console.log(`[MCPService] Original command:`, command);

    // Replace placeholders in command
    const processedCommand = command.map(arg => arg.replace('{openDirectory}', openDir));

    console.log(`[MCPService] Processed command:`, processedCommand);

    const commandKey = processedCommand.join('\u0000');
    const existing = this.localClients.get(serverId);

    if (existing && existing.commandKey === commandKey) {
      console.log(`[MCPService] Reusing existing client for ${serverId}`);
      return existing.client;
    }

    if (existing) {
      console.log(`[MCPService] Command changed, closing existing client for ${serverId}`);
      await this.closeLocalClient(serverId);
    }

    console.log(`[MCPService] Creating new MCP client for ${serverId}...`);
    const instance = await mcpClientFactory.createLocalClient(serverId, processedCommand);
    this.localClients.set(serverId, { ...instance, commandKey });
    console.log(`[MCPService] MCP client created successfully for ${serverId}`);
    return instance.client;
  }

  private async closeLocalClient(serverId: string): Promise<void> {
    const existing = this.localClients.get(serverId);
    if (existing) {
      this.localClients.delete(serverId);
      await existing.client.close();
    }
  }

  private async getRemoteSession(serverId: string, server: MCPServer): Promise<RemoteMCPInstance> {
    let session = this.remoteSessions.get(serverId);
    if (!session) {
      session = await mcpClientFactory.initializeRemoteSession(serverId, server);
      this.remoteSessions.set(serverId, session);
    }
    return session;
  }

  public async closeAll(): Promise<void> {
    for (const id of this.localClients.keys()) {
      await this.closeLocalClient(id);
    }
    this.remoteSessions.clear();
  }
}

// Helper functions for parsing responses (to avoid mixing logic)
async function parseToolsResponse(response: Response, serverName: string): Promise<any[]> {
  const data = await parseResponse(response);
  if (data?.error) {
    console.error(`[MCPService] Remote server ${serverName} returned error:`, data.error);
  }
  return data?.result?.tools || [];
}


async function parseResponse(response: Response): Promise<any> {
  return parseMCPResponse(response);
}




function toolsResponseOk(response: Response): boolean {
  return response.ok && response.status !== 406;
}

export const mcpService = new MCPService();
