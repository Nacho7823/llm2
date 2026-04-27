# Extension API Proxy Documentation

This document describes how extensions interact with the host system using the standardized API bridge and OpenAI-compatible proxy services.

## Overview

The system uses a standardized architecture where extensions interact with the host via:
1. **OpenAI Compatible Proxy**: For LLM interactions (chat, completion, streaming) with configurable tool policies.
2. **MCP Bridge**: For discovering and calling tools provided by MCP servers.

---

## 1. OpenAI Compatible Proxy Endpoints

The proxy allows extensions to leverage the system's LLM engine using the standard OpenAI schema. It provides different endpoints depending on the desired tool-calling policy.

### Common Parameters
- **Endpoint Base**: `/api/openai`
- **Method**: `POST`
- **Streaming**: Supports `stream: true` via Server-Sent Events (SSE).
- **Body**: Standard OpenAI `chat/completions` request body.

### Endpoints & Policies

| Endpoint | Mode | Description |
| :--- | :--- | :--- |
| `/api/openai/v1/chat/completions` | **Hybrid** | Includes system tools (e.g., `web_get`), all registered MCP tools, and tools passed in the request. |
| `/api/openai/tools/v1/chat/completions` | **Hybrid** | Alias for the standard endpoint. Recommended for clarity when using tools. |
| `/api/openai/external/v1/chat/completions` | **Pure External** | Only uses tools passed in the request body. **Exception**: Always includes Exa search tools if configured. |

### Tool Injection Logic (Hybrid Mode)
In **Hybrid** mode, the backend automatically injects:
- **System Tools**: `web_get` (Native fetch capability).
- **MCP Tools**: All tools from enabled MCP servers (Filesystem, Memory, etc.).
- **Manual Tools**: Any tools defined in the `tools` array of the request.

---

## 2. API Call Bridge (`/api/extensions/:id/call`)

Extensions can invoke MCP operations directly. This is useful for building custom UIs that need to list or call tools without going through an LLM.

- **Endpoint**: `POST /api/extensions/:id/call`
- **Request Body**:
```json
{
  "method": "mcp.listTools" | "mcp.callTool",
  "args": { ... }
}
```

### Supported Methods

#### `mcp.listTools`
Returns all tools from enabled MCP servers.
- **Args**: `{}`
- **Returns**: `{ result: { tools: MCPTool[] } }`

#### `mcp.callTool`
Executes a tool.
- **Args**: `{ toolName: string, arguments: object }`
- **Returns**: `{ result: object }`

---

## 3. Implementation Example (JavaScript)

### Hybrid Chat with Streaming
```javascript
const response = await fetch('/api/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        model: 'default',
        messages: [{ role: 'user', content: 'What is the content of https://google.com?' }],
        stream: true
    })
});

const reader = response.body.getReader();
const decoder = new TextDecoder();
// Read chunks from stream...
```

### Pure External Chat (Custom Tools)
```javascript
const response = await fetch('/api/openai/external/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        messages: [{ role: 'user', content: 'Use my special tool.' }],
        tools: [{
            type: 'function',
            function: {
                name: 'my_custom_tool',
                description: 'A tool defined by the extension',
                parameters: { type: 'object', properties: { val: { type: 'string' } } }
            }
        }]
    })
});
```

---

## 4. Extension Manifest (`manifest.json`)

Extensions must be enabled and declare their ID correctly.

```json
{
  "id": "my-extension-id",
  "name": "My Extension",
  "version": "1.0.0",
  "ui": {
    "route": "/extensions/my-extension-id",
    "title": "My Tool"
  },
  "apis": ["mcp"]
}
```

> [!IMPORTANT]
> The `id` in `manifest.json` must match the directory name of the extension for the static serving and API routing to work correctly.
