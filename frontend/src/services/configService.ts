import type { AppConfig, ConfigUpdate, MCPServer, MCPServerInput, MCPConfig } from '../../../shared/types';

const API_BASE = '/api';

export const configService = {
  async getConfig(): Promise<AppConfig> {
    const response = await fetch(`${API_BASE}/config`);

    if (!response.ok) {
      throw new Error(`Get config error: ${response.statusText}`);
    }

    return response.json();
  },

  async updateConfig(updates: Partial<AppConfig>): Promise<AppConfig> {
    const response = await fetch(`${API_BASE}/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });

    if (!response.ok) {
      throw new Error(`Update config error: ${response.statusText}`);
    }

    return response.json();
  },

  async updateKey(update: ConfigUpdate): Promise<void> {
    const response = await fetch(`${API_BASE}/config/key`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(update)
    });

    if (!response.ok) {
      throw new Error(`Update key error: ${response.statusText}`);
    }
  },

  async resetConfig(): Promise<AppConfig> {
    const response = await fetch(`${API_BASE}/config/reset`, {
      method: 'POST'
    });

    if (!response.ok) {
      throw new Error(`Reset config error: ${response.statusText}`);
    }

    return response.json();
  },

  async getMCPServers(): Promise<{ servers: Record<string, MCPServer> }> {
    const response = await fetch(`${API_BASE}/mcp`);
    if (!response.ok) {
      throw new Error(`Get MCP servers error: ${response.statusText}`);
    }
    return response.json();
  },

  async addMCPServer(server: MCPServerInput): Promise<MCPServer & { id: string }> {
    const response = await fetch(`${API_BASE}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(server)
    });
    if (!response.ok) {
      throw new Error(`Add MCP server error: ${response.statusText}`);
    }
    return response.json();
  },

  async updateMCPServer(id: string, updates: Partial<MCPServer>): Promise<MCPServer & { id: string }> {
    const response = await fetch(`${API_BASE}/mcp/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (!response.ok) {
      throw new Error(`Update MCP server error: ${response.statusText}`);
    }
    return response.json();
  },

  async deleteMCPServer(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/mcp/${id}`, {
      method: 'DELETE'
    });
    if (!response.ok) {
      throw new Error(`Delete MCP server error: ${response.statusText}`);
    }
  },

  async testMCPServer(id: string): Promise<{ success: boolean; tools?: unknown[]; error?: string }> {
    const response = await fetch(`${API_BASE}/mcp/${id}/test`, {
      method: 'POST'
    });
    if (!response.ok) {
      throw new Error(`Test MCP server error: ${response.statusText}`);
    }
    return response.json();
  },

  async restartMCPServers(): Promise<{ success: boolean; message?: string; error?: string }> {
    const response = await fetch(`${API_BASE}/mcp/restart`, {
      method: 'POST'
    });
    if (!response.ok) {
      throw new Error(`Restart MCP servers error: ${response.statusText}`);
    }
    return response.json();
  }
};