export interface MCPServer {
  type: 'remote' | 'local';
  name: string;
  url?: string;
  command?: string[];
  headers?: Record<string, string>;
  enabled: boolean;
}

export interface MCPServerInput {
  type: 'remote' | 'local';
  name: string;
  url?: string;
  command?: string[];
  headers?: Record<string, string>;
  enabled?: boolean;
}

export interface MCPConfig {
  servers: Record<string, MCPServer>;
}
