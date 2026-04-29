# Workspace MCP Server Redefinition (Embedded McpServer)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the child process-based MCP filesystem server with an embedded McpServer running in the same process, eliminating race conditions and process death issues.

**Architecture:** Create a local McpServer using functions imported from @modelcontextprotocol/server-filesystem/dist/lib.js directly in mcp-server.js. This eliminates the need for spawn/process management and provides instant directory switching.

**Tech Stack:** 
- @modelcontextprotocol/sdk (McpServer, StreamableHTTPServerTransport)
- @modelcontextprotocol/server-filesystem/dist/lib.js (helper functions)
- Node.js native fs/promises

---

## Task 1: Setup McpServer Imports and Initialization

**Files:**
- Modify: `D:\projects\modlm\app\extensions\workspace\mcp-server.js:1-20`

- [ ] **Step 1: Add imports at top of file**

Replace the imports section (lines 1-5) with:

```javascript
import http from 'http';
import { readFileSync, writeFileSync, statSync, existsSync, appendFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import path from 'path';

// MCP Server imports
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { randomUUID } from 'node:crypto';

// Filesystem helper functions (imported directly, avoiding child process)
import { 
  setAllowedDirectories,
  getAllowedDirectories,
  validatePath,
  getFileStats,
  readFileContent,
  writeFileContent,
  applyFileEdits,
  formatSize
} from "@modelcontextprotocol/server-filesystem/dist/lib.js";
import { normalizePath, expandHome } from "@modelcontextprotocol/server-filesystem/dist/path-utils.js";
import fs from 'fs/promises';
```

- [ ] **Step 2: Run to verify imports work**

Run: `cd D:\projects\modlm\app\extensions\workspace && node -e "import('@modelcontextprotocol/sdk/server/mcp.js').then(m => console.log('OK'))"`
Expected: OK (no errors)

- [ ] **Step 3: Commit**

```bash
git add extensions/workspace/mcp-server.js
git commit -m "feat: add McpServer imports for Task 1"
```

---

## Task 2: Create FilesystemServer Class

**Files:**
- Modify: `D:\projects\modlm\app\extensions\workspace\mcp-server.js` (add new section after imports)

- [ ] **Step 1: Create FilesystemServer class skeleton**

Add after imports section (around line 20):

```javascript
class FilesystemServer {
  constructor(workspaceDir) {
    this.workspaceDir = workspaceDir;
    this.server = null;
    this.transport = null;
  }

  async start() {
    // Set allowed directories for security validation
    setAllowedDirectories([this.workspaceDir]);
    
    // Create MCP server
    this.server = new McpServer({
      name: "secure-filesystem-server",
      version: "0.2.0"
    }, {
      capabilities: { tools: {}, logging: {} }
    });
    
    // Register filesystem tools
    this.registerTools();
    
    // Create transport and connect
    this.transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID()
    });
    
    await this.server.connect(this.transport);
    logInfo(`MCP Server started with workspace: ${this.workspaceDir}`);
  }

  registerTools() {
    // Tools registered here
    this.server.registerTool("list_directory", {
      title: "List Directory",
      description: "Get a detailed listing of all files and directories in a specified path.",
      inputSchema: { path: z.string() },
      outputSchema: { content: z.string() },
      annotations: { readOnlyHint: true }
    }, async ({ path: dirPath }) => {
      const validPath = await validatePath(dirPath);
      const entries = await fs.readdir(validPath, { withFileTypes: true });
      const formatted = entries
        .map(e => `${e.isDirectory() ? "[DIR]" : "[FILE]"} ${e.name}`)
        .join("\n");
      return { content: [{ type: "text", text: formatted }] };
    });
    
    // Additional tools can be registered here
  }

  async handleRequest(req, res, body) {
    if (!this.transport) {
      throw new Error("Server not started");
    }
    return this.transport.handleRequest(req, res, body);
  }

  setWorkspace(newDir) {
    this.workspaceDir = newDir;
    setAllowedDirectories([newDir]);
    logInfo(`Workspace changed to: ${newDir}`);
  }
}
```

- [ ] **Step 2: Run to verify class can be instantiated**

Run: Create a test script to check syntax
Expected: No syntax errors

- [ ] **Step 3: Commit**

```bash
git add extensions/workspace/mcp-server.js
git commit -m "feat: add FilesystemServer class"
```

---

## Task 3: Replace HTTP Handler with MCP Server

**Files:**
- Modify: `D:\projects\modlm\app\extensions\workspace\mcp-server.js` (HTTP handler section)

- [ ] **Step 1: Replace startServer with FilesystemServer initialization**

Replace the existing server.start/PORT logic with:

```javascript
const __dirname = dirname(fileURLToPath(import.meta.url));
const WORKDIR_FILE = join(__dirname, 'workspace-dir.json');
const LOG_FILE = join(__dirname, 'mcp-server.log');

// Logging function
function log(level, message) {
  const timestamp = new Date().toISOString();
  const logLine = `[${timestamp}] [${level}] ${message}`;
  try {
    appendFileSync(LOG_FILE, logLine + '\n');
  } catch (e) {
    console.error('[MCP-Server] Log write failed:', e.message);
  }
  if (level === 'ERROR') {
    console.error(message);
  } else {
    console.log(message);
  }
}

function logInfo(message) { log('INFO', message); }
function logError(message) { log('ERROR', message); }

function getWorkspaceDir() {
  try {
    if (existsSync(WORKDIR_FILE)) {
      const data = JSON.parse(readFileSync(WORKDIR_FILE, 'utf-8'));
      if (data.workingDirectory) {
        logInfo(`Read workingDirectory from local file: ${data.workingDirectory}`);
        return data.workingDirectory;
      }
    }
  } catch (err) {
    logError(`Error reading working directory: ${err.message}`);
  }
  logInfo(`Using default directory: ${__dirname}`);
  return __dirname;
}

let fsServer = null;
const PORT = process.env.MCP_SERVER_PORT || 3001;

// Create HTTP server
const server = http.createServer(async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Mcp-Session-Id');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Health endpoint
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      status: 'ok', 
      workspace: fsServer?.workspaceDir || getWorkspaceDir()
    }));
    return;
  }

  // REST API: get-directory
  if (req.method === 'GET' && req.url.startsWith('/api/workspace/workspace-extension/get-directory')) {
    const workingDir = getWorkspaceDir();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ workingDirectory: workingDir }));
    return;
  }

  // REST API: set-directory
  if (req.method === 'POST' && req.url === '/api/workspace/workspace-extension/set-directory') {
    let body = '';
    for await (const chunk of req) body += chunk;
    try {
      const { path: newPath } = JSON.parse(body);
      const stats = statSync(newPath);
      if (!stats.isDirectory()) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Path is not a directory' }));
        return;
      }
      writeFileSync(WORKDIR_FILE, JSON.stringify({ workingDirectory: newPath }, null, 2));
      logInfo(`Saved working directory to: ${newPath}`);
      
      // Update server's allowed directories instantly (no restart needed!)
      if (fsServer) {
        fsServer.setWorkspace(newPath);
      }
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, path: newPath }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // REST API: browse
  if (req.method === 'GET' && req.url.startsWith('/api/workspace/workspace-extension/browse')) {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const pathParam = url.searchParams.get('path');
    let targetPath = pathParam || getWorkspaceDir();
    try {
      const entries = fs.readdirSync(targetPath);
      const items = entries.map(file => {
        const fullPath = join(targetPath, file);
        try {
          return { name: file, path: fullPath, isDirectory: statSync(fullPath).isDirectory() };
        } catch {
          return { name: file, path: fullPath, isDirectory: false };
        }
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        currentPath: targetPath,
        parentPath: join(targetPath, '..'),
        items: items.sort((a, b) => {
          if (a.isDirectory === b.isDirectory) return a.name.localeCompare(b.name);
          return a.isDirectory ? -1 : 1;
        })
      }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // JSON-RPC endpoint (MCP protocol)
  if (req.method === 'POST') {
    let body = '';
    for await (const chunk of req) body += chunk;
    try {
      const request = JSON.parse(body);
      const { jsonrpc, id, method, params } = request;
      
      logInfo(`JSON-RPC ${method} (id: ${id})`);
      
      if (method === 'initialize') {
        const response = {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2025-11-25',
            capabilities: { tools: {} },
            serverInfo: { name: 'workspace-mcp', version: '1.0.0' }
          }
        };
        res.setHeader('Mcp-Session-Id', 'workspace-session');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(response));
        return;
      }
      
      if (method === 'notifications/initialized') {
        res.writeHead(204);
        res.end();
        return;
      }
      
      if (method === 'tools/list') {
        // List registered tools
        const tools = [
          { name: 'list_directory', description: 'List directory contents' },
          { name: 'read_text_file', description: 'Read file contents' },
          // Add more as needed
        ];
        res.writeHead(200);
        res.end(JSON.stringify({ jsonrpc: '2.0', id, result: { tools } }));
        return;
      }
      
      if (method === 'tools/call') {
        // Handle tool call via the server's internal methods
        // For now, return a simple response
        const toolName = params.name;
        const args = params.arguments || {};
        
        let result;
        if (toolName === 'list_directory') {
          const validPath = await validatePath(args.path || fsServer.workspaceDir);
          const entries = await fs.readdir(validPath, { withFileTypes: true });
          const formatted = entries
            .map(e => `${e.isDirectory() ? "[DIR]" : "[FILE]"} ${e.name}`)
            .join("\n");
          result = { content: [{ type: "text", text: formatted }] };
        } else {
          throw new Error(`Unknown tool: ${toolName}`);
        }
        
        res.writeHead(200);
        res.end(JSON.stringify({ jsonrpc: '2.0', id, result }));
        return;
      }
      
      res.writeHead(404);
      res.end(JSON.stringify({ jsonrpc: '2.0', id, error: 'Method not found' }));
      
    } catch (err) {
      logError(`Request error: ${err.message}`);
      res.writeHead(500);
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  res.writeHead(405);
  res.end(JSON.stringify({ error: 'Method not allowed' }));
});

server.listen(PORT, '0.0.0.0', async () => {
  logInfo(`HTTP server running on http://0.0.0.0:${PORT}`);
  
  // Initialize embedded MCP server
  const initialDir = getWorkspaceDir();
  fsServer = new FilesystemServer(initialDir);
  await fsServer.start();
});
```

- [ ] **Step 2: Test the server starts**

Run: `node D:\projects\modlm\app\extensions\workspace\mcp-server.js`
Expected: Server starts on port 3001, no process.exit errors

- [ ] **Step 3: Commit**

```bash
git add extensions/workspace/mcp-server.js
git commit -m "feat: replace HTTP handler with MCP server"
```

---

## Task 4: Test Directory Change Without Errors

**Files:**
- Test: `D:\projects\modlm\app\extensions\workspace\mcp-server.js`

- [ ] **Step 1: Test health endpoint**

Run: `curl http://localhost:3001/health`
Expected: `{"status":"ok","workspace":"D:\\..."}`

- [ ] **Step 2: Test directory listing**

Run: `curl -X POST http://localhost:3001/api/extensions/workspace/call -H "Content-Type: application/json" -d '{"method":"mcp.callTool","args":{"toolName":"list_directory","arguments":{"path":"D:\\compilers"}}}'`
Expected: Valid JSON with directory contents

- [ ] **Step 3: Test changing directory**

Run: `curl -X POST http://localhost:3001/api/workspace/workspace-extension/set-directory -H "Content-Type: application/json" -d '{"path":"D:\\facultad"}'`
Expected: Success response

- [ ] **Step 4: Verify no 500 errors in console**

Expected: No "process not running" errors

- [ ] **Step 5: Commit**

```bash
git commit -m "test: verify directory change works without errors"
```

---

## Task 5: Add Additional Tools (Optional - Future)

**Files:**
- Modify: `D:\projects\modlm\app\extensions\workspace\mcp-server.js` (in registerTools method)

This task is optional - the basic implementation should work for most use cases. If needed later, add:
- read_text_file
- write_file
- get_file_info
- directory_tree

- [ ] **Skip unless needed**

---

## Verification: Functional Tests

After completing all tasks, run these final verification tests:

- [ ] **Test 1: Server starts**

```bash
curl http://localhost:3001/health
```
Expected: `{"status":"ok","workspace":"..."}`

- [ ] **Test 2: List directory**

```bash
curl -X POST http://localhost:3001/ -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"list_directory","arguments":{"path":"D:\\compilers"}}}'
```
Expected: JSON with "[DIR] androidSDK..." etc.

- [ ] **Test 3: Change directory**

```bash
curl -X POST http://localhost:3001/api/workspace/workspace-extension/set-directory -H "Content-Type: application/json" -d '{"path":"D:\\facultad"}'
```
Expected: `{"success":true,"path":"D:\\facultad"}`

- [ ] **Test 4: List new directory**

```bash
curl -X POST http://localhost:3001/ -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"list_directory","arguments":{"path":"D:\\facultad"}}}'
```
Expected: JSON with new directory contents

---

## Summary of Changes

| Task | Change | Lines Modified |
|------|--------|----------------|
| 1 | Add McpServer imports | +20 |
| 2 | Create FilesystemServer class | +60 |
| 3 | Replace HTTP handler | +150 |
| 4 | Test functionality | Testing |
| 5 | Additional tools | Optional |

**Total estimated modification:** ~230 lines added, ~200 removed (old spawn code)

---

## Execution Handoff

**Plan complete and saved to `docs/superpowers/plans/2026-04-28-workspace-mcp-server-redesign.md`. Two execution options:**

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**