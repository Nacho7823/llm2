import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { MCPServer } from 'shared/types/index.js';
import { parseMCPResponse } from './mcpUtils.js';


export interface LocalMCPClientInstance {
  client: Client;
  transport: StdioClientTransport;
}

export interface RemoteMCPInstance {
  sessionId: string;
  serverUrl: string;
  headers: HeadersInit;
}

export class MCPClientFactory {
  public async createLocalClient(serverId: string, command: string[]): Promise<LocalMCPClientInstance> {
    const env = Object.fromEntries(
      Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined)
    );

    const transport = new StdioClientTransport({
      command: command[0],
      args: command.slice(1),
      env
    });
    
    const client = new Client({ name: 'modlm', version: '1.0.0' }, { capabilities: {} });
    await client.connect(transport);
    
    return { client, transport };
  }

  public async initializeRemoteSession(serverId: string, server: MCPServer): Promise<RemoteMCPInstance> {
    if (!server.url) throw new Error('Server URL is required');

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
      throw new Error(`Initialize failed: HTTP ${initResponse.status}`);
    }

    const data = await parseMCPResponse(initResponse);
    const sessionId = (data?.result?.sessionId as string | undefined) || 
                      initResponse.headers.get('mcp-session-id') || 
                      initResponse.headers.get('Mcp-Session-Id');



    let sessionHeaders = { ...headers };
    if (sessionId) {
      sessionHeaders = { ...headers, 'Mcp-Session-Id': sessionId };
    }

    await fetch(server.url, {
      method: 'POST',
      headers: sessionHeaders,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        method: 'notifications/initialized'
      })
    });

    return { sessionId: sessionId || '', serverUrl: server.url, headers: sessionHeaders };
  }
}

export const mcpClientFactory = new MCPClientFactory();
