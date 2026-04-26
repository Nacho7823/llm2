# MCP Support Design

## Overview
Add MCP (Model Context Protocol) server configuration to Settings page, allowing users to connect external MCP servers and use their tools in chat.

## Data Types (shared/types/config.ts)

```typescript
interface MCPConfig {
  servers: Record<string, MCPServer>;
}

interface MCPServer {
  type: 'remote' | 'local';
  name: string;
  url?: string;           // for type: 'remote'
  command?: string[];     // for type: 'local'
  headers?: Record<string, string>;
  enabled: boolean;
}
```

## Backend

### API Endpoints
- `GET /api/mcp` - get all servers
- `POST /api/mcp` - add server
- `PUT /api/mcp/:id` - update server
- `DELETE /api/mcp/:id` - remove server
- `POST /api/mcp/:id/test` - test connection

### File: backend/src/apis/mcpApi.ts
- New file with MCP server management
- Uses @modelcontextprotocol/server (already installed)

## Frontend

### UI: frontend/src/components/Settings.tsx
- New "MCP Servers" section
- List of servers with add/edit/delete
- Form: type (remote/local), name, URL or command, headers, enabled toggle
- Test connection button

### Service: frontend/src/services/configService.ts
- Add methods for MCP server management

## Integration with LLM

### File: backend/src/llms/llm.ts
- On chat, get enabled MCP servers
- Connect to each and get available tools
- Pass tools to LLM

## Acceptance Criteria
1. User can add/edit/delete MCP servers in Settings
2. User can test MCP server connection
3. Enabled MCP servers' tools are available in chat
4. Config persists across restarts