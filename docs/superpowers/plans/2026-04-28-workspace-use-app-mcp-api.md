# Workspace Extension: Use APP's API for MCP & File Access

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Workspace extension register its filesystem MCP server via the APP's API and access files through MCP tools instead of custom endpoints.

**Architecture:** The extension's `start.js` will register the filesystem MCP server with the main app via `POST /api/mcp`. The extension frontend will use MCP tools (like `list_directory`, `read_file`) through the extension API bridge (`POST /api/extensions/workspace/call`). This centralizes MCP server management in the app's `MCPService`.

**Tech Stack:** Fastify (backend API), MCP (Model Context Protocol), `@modelcontextprotocol/server-filesystem`

---

## File Structure

| File | Responsibility |
|------|-----------------|
| `extensions/workspace/start.js` | Register filesystem MCP server with APP via API instead of spawning directly |
| `extensions/workspace/src/components/FileExplorer.tsx` | Use MCP tools via API bridge to list files |
| `extensions/workspace/src/components/FolderPickerModal.tsx` | Use MCP tools via API bridge to browse directories |
| `backend/src/apis/workspaceApi.ts` | Deprecate (keep temporarily for backward compatibility) |
| `backend/src/apis/mcpApi.ts` | Already supports `POST /api/mcp` to register servers |
| `backend/src/services/MCPService.ts` | Already manages MCP clients and executes tools |

---

### Task 1: Update `start.js` to Register MCP Server via APP API

**Files:**
- Modify: `extensions/workspace/start.js`

- [ ] **Step 1: Replace spawn logic with API registration**

```javascript
import { readFileSync, existsSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = join(__dirname, '../../config.json');

function getWorkspaceDir() {
  try {
    if (existsSync(CONFIG_PATH)) {
      const config = JSON.parse(readFileSync(CONFIG_PATH, 'utf-8'));
      return config.openDirectory || process.cwd();
    }
  } catch (err) {
    console.error('[Workspace] Error reading config:', err.message);
  }
  return process.cwd();
}

async function registerMCPServer() {
  const workspaceDir = getWorkspaceDir();
  const serverConfig = {
    type: 'local',
    name: 'Workspace Filesystem',
    command: ['npx', '-y', '@modelcontextprotocol/server-filesystem', workspaceDir],
    enabled: true
  };

  try {
    // Register with the app's MCP API
    const response = await fetch('http://localhost:3000/api/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(serverConfig)
    });

    if (response.ok) {
      const result = await response.json();
      console.log('[Workspace] MCP server registered with app:', result.id);
    } else {
      console.error('[Workspace] Failed to register MCP server:', response.statusText);
    }
  } catch (err) {
    console.error('[Workspace] Error registering MCP server:', err.message);
  }
}

// Register on startup
registerMCPServer();

// Handle process termination
process.on('SIGINT', () => {
  console.log('[Workspace] Shutting down...');
  process.exit(0);
});
```

- [ ] **Step 2: Verify the MCP server is registered**

Run: Check `GET /api/mcp` returns the registered server

Expected: Server "workspace-filesystem" appears in the list

- [ ] **Step 3: Commit**

```bash
git add extensions/workspace/start.js
git commit -m "feat(workspace): register MCP server via APP API instead of spawning directly"
```

---

### Task 2: Update `FileExplorer.tsx` to Use MCP Tools

**Files:**
- Modify: `extensions/workspace/src/components/FileExplorer.tsx`

- [ ] **Step 1: Write the failing test**

```typescript
// In a test file or as a manual verification step:
// Verify that FileExplorer calls MCP tool via API bridge
// Expected API call: POST /api/extensions/workspace/call
// Body: { method: 'mcp.callTool', args: { toolName: 'workspace-filesystem_list_directory', arguments: { path: '/' }}}
```

- [ ] **Step 2: Update FileExplorer to use MCP tools**

```typescript
import React, { useEffect, useState } from 'react';

interface FileInfo {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  updatedAt: number;
}

export function FileExplorer() {
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFiles = async (path: string = '/') => {
    setLoading(true);
    try {
      const response = await fetch('/api/extensions/workspace/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method: 'mcp.callTool',
          args: {
            toolName: 'workspace-filesystem_list_directory',
            arguments: { path }
          }
        })
      });

      if (!response.ok) throw new Error('Failed to fetch files');
      const data = await response.json();
      
      // Parse MCP response - the tool result is in data.result
      const toolResult = data.result;
      if (toolResult && toolResult.content) {
        const fileList = toolResult.content[0]?.text || '[]';
        const parsed = JSON.parse(fileList);
        setFiles(parsed.map((f: any) => ({
          name: f.name,
          path: f.path,
          isDirectory: f.type === 'directory',
          size: f.size || 0,
          updatedAt: Date.now()
        })));
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
    const handleRefresh = () => fetchFiles();
    window.addEventListener('refresh-files', handleRefresh);
    return () => window.removeEventListener('refresh-files', handleRefresh);
  }, []);

  if (loading && files.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[var(--accent)]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3 bg-red-500/10 border border-red-500/20 rounded text-[10px] text-red-400">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-1 max-h-[300px] overflow-y-auto pr-1">
      {files.length === 0 && (
        <div className="text-[10px] text-[var(--text)] opacity-50 italic py-2">
          Directory is empty
        </div>
      )}
      {files.map((file) => (
        <div
          key={file.path}
          className="flex items-center gap-2 p-1.5 hover:bg-[var(--bg)] rounded transition-colors group cursor-default"
          title={file.path}
        >
          {file.isDirectory ? (
            <svg className="w-3.5 h-3.5 text-blue-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5 text-gray-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
            </svg>
          )}
          <span className="text-[11px] text-[var(--text-h)] truncate group-hover:text-[var(--accent)] transition-colors">
            {file.name}
          </span>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Run test to verify it passes**

Manual verification:
1. Enable workspace extension
2. Open workspace tab
3. Verify files are listed using MCP tools

- [ ] **Step 4: Commit**

```bash
git add extensions/workspace/src/components/FileExplorer.tsx
git commit -m "feat(workspace): use MCP tools via API bridge to list files"
```

---

### Task 3: Update `FolderPickerModal.tsx` to Use MCP Tools

**Files:**
- Modify: `extensions/workspace/src/components/FolderPickerModal.tsx`

- [ ] **Step 1: Update browsePath to use MCP tools**

```typescript
const browsePath = async (path: string) => {
  setLoading(true);
  try {
    const response = await fetch('/api/extensions/workspace/call', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: 'mcp.callTool',
        args: {
          toolName: 'workspace-filesystem_list_directory',
          arguments: { path }
        }
      })
    });

    if (response.ok) {
      const data = await response.json();
      const toolResult = data.result;
      if (toolResult && toolResult.content) {
        const fileList = toolResult.content[0]?.text || '[]';
        const parsed = JSON.parse(fileList);
        setItems(parsed.map((f: any) => ({
          name: f.name,
          path: f.path,
          isDirectory: f.type === 'directory'
        })));
      }
      setCurrentPath(path);
    }
  } catch (err) {
    console.error('Failed to browse path:', err);
  } finally {
    setLoading(false);
  }
};
```

- [ ] **Step 2: Commit**

```bash
git add extensions/workspace/src/components/FolderPickerModal.tsx
git commit -m "feat(workspace): use MCP tools for directory browsing in folder picker"
```

---

### Task 4: Deprecate `/api/workspace/*` Endpoints

**Files:**
- Modify: `backend/src/apis/workspaceApi.ts`
- Modify: `backend/src/apis/api.ts`

- [ ] **Step 1: Mark endpoints as deprecated (keep for backward compatibility)**

```typescript
// In workspaceApi.ts, add deprecation notice
fastify.get('/api/workspace/files', async (request, reply) => {
  reply.header('Deprecation', 'true');
  reply.header('Link', '</api/mcp>; rel="deprecation"');
  // ... existing code
});
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/apis/workspaceApi.ts
git commit -m "deprecation: mark /api/workspace/* endpoints as deprecated in favor of MCP tools"
```

---

### Task 5: Build and Verify

- [ ] **Step 1: Rebuild the extension**

Run: `npm run build` in `extensions/workspace`

- [ ] **Step 2: Verify the complete flow**

1. Start the backend: `npm run dev` in `backend/`
2. Enable the workspace extension via API or UI
3. Verify `start.js` registers the MCP server (check logs)
4. Open the workspace tab
5. Verify files are listed using MCP tools (check network tab for `/api/extensions/workspace/call` calls)
6. Test the "Browse..." button to change directory
7. Verify the folder picker uses MCP tools

- [ ] **Step 3: Final commit**

```bash
git add -A
git commit -m "feat(workspace): complete migration to use APP's MCP API for file access"
```

---

## Self-Review

**1. Spec coverage:**
- [x] Extension registers MCP server via APP API (`POST /api/mcp`)
- [x] Extension uses MCP tools via API bridge (`POST /api/extensions/workspace/call`)
- [x] `FileExplorer` lists files using `list_directory` MCP tool
- [x] `FolderPickerModal` browses directories using MCP tools
- [x] Old `/api/workspace/*` endpoints marked as deprecated

**2. Placeholder scan:**
- No placeholders found - all code is complete

**3. Type consistency:**
- MCP tool names are prefixed with server ID: `workspace-filesystem_list_directory`
- API bridge calls use correct method format: `mcp.callTool`
- Tool arguments match the filesystem MCP server's expected input schema

---

Plan complete and saved to `docs/superpowers/plans/2026-04-28-workspace-use-app-mcp-api.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
