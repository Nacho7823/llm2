# Workspace Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert the hardcoded Workspace tab into a standalone extension with its own backend that spawns the `@modelcontextprotocol/server-filesystem` MCP server.

**Architecture:** Extract Workspace UI components (FileExplorer, FolderPickerModal, WorkspacePanel) from the main frontend into a new extension under `extensions/workspace/`. Create a `start.js` backend that reads `config.json` for the workspace directory and spawns the MCP filesystem server. Remove all hardcoded references to `openDirectory` and the `file` MCP server from config.ts, RightSidebar.tsx, and config.json.

**Tech Stack:** React, Vite, TypeScript, Fastify (backend), @modelcontextprotocol/server-filesystem (MCP server), child_process spawn

---

## File Structure

| File | Action | Responsibility |
|------|--------|-----------------|
| `extensions/workspace/manifest.json` | Create | Extension manifest with id, ui route, start command |
| `extensions/workspace/package.json` | Create | NPM dependencies for React frontend |
| `extensions/workspace/vite.config.ts` | Create | Vite build configuration |
| `extensions/workspace/index.html` | Create | HTML entry point with CSS variables |
| `extensions/workspace/start.js` | Create | Backend that spawns MCP filesystem server |
| `extensions/workspace/src/main.tsx` | Create | React entry point |
| `extensions/workspace/src/App.tsx` | Create | Main UI component with workspace UI |
| `extensions/workspace/src/components/FileExplorer.tsx` | Create | File listing component (from frontend) |
| `extensions/workspace/src/components/FolderPickerModal.tsx` | Create | Folder selection modal (from frontend) |
| `extensions/workspace/src/components/WorkspacePanel.tsx` | Create | Workspace panel logic (from RightSidebar.tsx) |
| `backend/src/config.ts` | Modify | Remove hardcoded `file` MCP server and `openDirectory` |
| `frontend/src/components/RightSidebar.tsx` | Modify | Remove Workspace tab and hardcoded references |
| `config.json` | Modify | Remove `file` server entry and `openDirectory` |

---

### Task 1: Create Extension Manifest

**Files:**
- Create: `extensions/workspace/manifest.json`

- [ ] **Step 1: Create the manifest.json file**

```json
{
  "id": "workspace",
  "name": "Workspace",
  "version": "1.0.0",
  "description": "File explorer and workspace management with filesystem MCP integration",
  "author": "modlm",
  "enabled": true,
  "ui": {
    "route": "/extensions/workspace",
    "title": "Workspace"
  },
  "entry": "dist/index.html",
  "apis": ["filesystem", "mcp"],
  "start": "node start.js"
}
```

- [ ] **Step 2: Verify manifest.json is valid JSON**

Run: `node -e "console.log(JSON.parse(require('fs').readFileSync('extensions/workspace/manifest.json', 'utf-8')))"`
Expected: Outputs the manifest object without errors

- [ ] **Step 3: Commit**

```bash
git add extensions/workspace/manifest.json
git commit -m "feat: add workspace extension manifest"
```

---

### Task 2: Create Package.json and Build Config

**Files:**
- Create: `extensions/workspace/package.json`
- Create: `extensions/workspace/vite.config.ts`
- Create: `extensions/workspace/index.html`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "workspace",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^19.2.0",
    "react-dom": "^19.2.0"
  },
  "devDependencies": {
    "@types/react": "^19.2.0",
    "@types/react-dom": "^19.2.0",
    "@vitejs/plugin-react": "^4.4.1",
    "typescript": "~5.7.3",
    "vite": "^6.3.3"
  }
}
```

- [ ] **Step 2: Create vite.config.ts**

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]'
      }
    }
  },
  server: {
    port: 5175,
    strictPort: true,
  }
})
```

- [ ] **Step 3: Create index.html with CSS variables**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Workspace</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body, #root { width: 100%; height: 100%; overflow: hidden; }
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
      :root {
        --bg: #1a1a2e;
        --bg-secondary: #16213e;
        --text: #e0e0e0;
        --text-h: #ffffff;
        --accent: #00d4ff;
        --border: #2a2a4a;
      }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 4: Install dependencies**

Run: `cd extensions/workspace && npm install`
Expected: Dependencies installed successfully

- [ ] **Step 5: Commit**

```bash
git add extensions/workspace/package.json extensions/workspace/vite.config.ts extensions/workspace/index.html
git commit -m "feat: add workspace extension build config and HTML"
```

---

### Task 3: Create start.js Backend

**Files:**
- Create: `extensions/workspace/start.js`

- [ ] **Step 1: Create start.js that spawns MCP filesystem server**

```javascript
import { spawn } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { join, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = join(__dirname, '../../config.json');

let filesystemProcess = null;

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

function startFilesystemServer() {
  if (filesystemProcess) {
    console.log('[Workspace] Killing existing filesystem server...');
    filesystemProcess.kill();
  }

  const workspaceDir = getWorkspaceDir();
  console.log(`[Workspace] Starting filesystem MCP server for: ${workspaceDir}`);

  filesystemProcess = spawn('npx', ['-y', '@modelcontextprotocol/server-filesystem', workspaceDir], {
    cwd: __dirname,
    stdio: 'inherit',
    shell: true,
    env: { ...process.env }
  });

  filesystemProcess.on('error', (err) => {
    console.error('[Workspace] Failed to start filesystem server:', err);
  });

  filesystemProcess.on('exit', (code) => {
    console.log(`[Workspace] Filesystem server exited with code ${code}`);
    filesystemProcess = null;
    if (code !== 0 && code !== null) {
      console.log('[Workspace] Server crashed, waiting for restart or config change.');
    }
  });
}

// Watch for config changes (optional: restart on config change)
// For now, just start once
startFilesystemServer();

// Handle process termination
process.on('SIGINT', () => {
  console.log('[Workspace] Shutting down...');
  if (filesystemProcess) {
    filesystemProcess.kill();
  }
  process.exit(0);
});
```

- [ ] **Step 2: Test start.js runs without errors**

Run: `node extensions/workspace/start.js`
Expected: Outputs "[Workspace] Starting filesystem MCP server for: <dir>" and server starts

- [ ] **Step 3: Commit**

```bash
git add extensions/workspace/start.js
git commit -m "feat: add workspace extension backend with MCP filesystem server"
```

---

### Task 4: Create TypeScript Types for Extension

**Files:**
- Create: `extensions/workspace/src/vite-env.d.ts`

- [ ] **Step 1: Create vite-env.d.ts for TypeScript support**

```typescript
/// <reference types="vite/client" />
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Commit**

```bash
git add extensions/workspace/src/vite-env.d.ts extensions/workspace/tsconfig.json
git commit -m "feat: add TypeScript config for workspace extension"
```

---

### Task 5: Create FileExplorer Component

**Files:**
- Create: `extensions/workspace/src/components/FileExplorer.tsx`

- [ ] **Step 1: Create FileExplorer.tsx**

```tsx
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

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/workspace/files');
      if (!response.ok) throw new Error('Failed to fetch files');
      const data = await response.json();
      setFiles(data.files || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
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

- [ ] **Step 2: Commit**

```bash
git add extensions/workspace/src/components/FileExplorer.tsx
git commit -m "feat: add FileExplorer component to workspace extension"
```

---

### Task 6: Create FolderPickerModal Component

**Files:**
- Create: `extensions/workspace/src/components/FolderPickerModal.tsx`

- [ ] **Step 1: Create FolderPickerModal.tsx**

```tsx
import React, { useState } from 'react';

interface FolderPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (path: string) => void;
  initialPath?: string;
}

export function FolderPickerModal({ isOpen, onClose, onSelect, initialPath }: FolderPickerModalProps) {
  const [currentPath, setCurrentPath] = useState(initialPath || '');
  const [items, setItems] = useState<Array<{ name: string; path: string; isDirectory: boolean }>>([]);
  const [loading, setLoading] = useState(false);

  const browsePath = async (path: string) => {
    setLoading(true);
    try {
      const url = `/api/workspace/files?path=${encodeURIComponent(path)}`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setItems(data.files || []);
        setCurrentPath(path);
      }
    } catch (err) {
      console.error('Failed to browse path:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = () => {
    if (currentPath) {
      onSelect(currentPath);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg p-6 w-96">
        <h2 className="text-sm font-bold text-[var(--text-h)] uppercase tracking-wider mb-4">
          Select Workspace Folder
        </h2>
        
        <input
          type="text"
          value={currentPath}
          onChange={(e) => setCurrentPath(e.target.value)}
          className="w-full p-2 bg-[var(--bg)] border border-[var(--border)] rounded text-[var(--text)] text-xs mb-4"
          placeholder="Enter path..."
        />

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => browsePath(currentPath)}
            className="px-3 py-1 bg-[var(--accent)] text-white rounded text-xs"
          >
            Browse
          </button>
        </div>

        <div className="max-h-40 overflow-y-auto mb-4">
          {items.filter(i => i.isDirectory).map((item) => (
            <div
              key={item.path}
              onClick={() => browsePath(item.path)}
              className="p-2 hover:bg-[var(--bg)] cursor-pointer text-xs text-[var(--text)]"
            >
              {item.name}
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1 border border-[var(--border)] rounded text-xs text-[var(--text)]"
          >
            Cancel
          </button>
          <button
            onClick={handleSelect}
            className="px-3 py-1 bg-[var(--accent)] text-white rounded text-xs"
          >
            Select
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add extensions/workspace/src/components/FolderPickerModal.tsx
git commit -m "feat: add FolderPickerModal component to workspace extension"
```

---

### Task 7: Create WorkspacePanel Component

**Files:**
- Create: `extensions/workspace/src/components/WorkspacePanel.tsx`

- [ ] **Step 1: Create WorkspacePanel.tsx**

```tsx
import React, { useState } from 'react';
import { FileExplorer } from './FileExplorer';
import { FolderPickerModal } from './FolderPickerModal';

export function WorkspacePanel() {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [workspaceDir, setWorkspaceDir] = useState<string>('');

  const handleSelectFolder = async (path: string) => {
    try {
      const response = await fetch('/api/workspace/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
      });
      if (response.ok) {
        setWorkspaceDir(path);
        setIsPickerOpen(false);
        window.location.reload();
      }
    } catch (err) {
      console.error('Failed to update workspace:', err);
    }
  };

  return (
    <div className="p-4">
      <div className="mb-4">
        <div className="flex items-center gap-2 p-3 bg-[var(--bg)] rounded-lg border border-[var(--border)] text-[10px] text-[var(--text)] group hover:border-[var(--accent)]/30 transition-all mb-4">
          <svg className="w-4 h-4 text-[var(--accent)] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          <span className="truncate font-mono" title={workspaceDir}>{workspaceDir || 'No workspace set'}</span>
        </div>

        <button
          onClick={() => setIsPickerOpen(true)}
          className="flex items-center gap-1 text-[10px] text-[var(--accent)] font-bold bg-[var(--accent)]/10 px-2 py-1 rounded transition-all hover:opacity-80"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          Browse...
        </button>
      </div>

      <div className="flex justify-between items-center mb-3">
        <span className="text-[10px] font-bold text-[var(--text)] uppercase tracking-wider">Project Files</span>
        <button
          onClick={() => window.location.reload()}
          className="text-[var(--text)] opacity-40 hover:opacity-100 hover:text-[var(--accent)] transition-all"
          title="Refresh files"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      <FileExplorer />

      <FolderPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelect={handleSelectFolder}
        initialPath={workspaceDir}
      />
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add extensions/workspace/src/components/WorkspacePanel.tsx
git commit -m "feat: add WorkspacePanel component to workspace extension"
```

---

### Task 8: Create Main.tsx and App.tsx

**Files:**
- Create: `extensions/workspace/src/main.tsx`
- Create: `extensions/workspace/src/App.tsx`

- [ ] **Step 1: Create main.tsx**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 2: Create App.tsx**

```tsx
import React from 'react';
import { WorkspacePanel } from './components/WorkspacePanel';

export function App() {
  return (
    <div className="w-full h-full bg-[var(--bg)] text-[var(--text)]">
      <header className="flex items-center justify-between px-4 py-2 border-b border-[var(--border)] bg-[var(--bg-secondary)]">
        <h1 className="text-sm font-semibold text-[var(--text-h)]">Workspace</h1>
      </header>
      <div className="flex-1 min-h-0 overflow-hidden p-4">
        <WorkspacePanel />
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Build the extension**

Run: `cd extensions/workspace && npm run build`
Expected: Build completes successfully, output in `dist/` folder

- [ ] **Step 4: Commit**

```bash
git add extensions/workspace/src/main.tsx extensions/workspace/src/App.tsx
git commit -m "feat: add main entry point and App component to workspace extension"
```

---

### Task 9: Remove Hardcoded Workspace from RightSidebar.tsx

**Files:**
- Modify: `frontend/src/components/RightSidebar.tsx`

- [ ] **Step 1: Create backup of RightSidebar.tsx**

Run: `cp "frontend/src/components/RightSidebar.tsx" "frontend/src/components/RightSidebar.tsx.backup"`

- [ ] **Step 2: Remove Workspace tab and related code from RightSidebar.tsx**

Remove these sections:
- Line 14: `const [activeTab, setActiveTab] = useState<'config' | 'workspace' | 'agents'>('config');` → Change to `const [activeTab, setActiveTab] = useState<'config' | 'agents'>('config');`
- Lines 38-54: `isWorkspaceEnabled` and `handleToggleWorkspace` - REMOVE
- Lines 68-73: Workspace tab button - REMOVE
- Lines 126-177: Workspace tab content - REMOVE
- Lines 185-189: FolderPickerModal in Workspace context - REMOVE (keep for other uses if needed)
- Import of `FileExplorer`, `FolderPickerModal` from '.' - REMOVE
- Keep `AgentsSection` import

The modified RightSidebar.tsx should look like:

```tsx
import React, { useState } from 'react';
import { SidebarSection, Slider } from './SidebarModules';
import { useConfigStore } from '../store/configStore';
import { AgentsSection } from './AgentsSection';

interface RightSidebarProps {
  isOpen: boolean;
}

export function RightSidebar({ isOpen }: RightSidebarProps) {
  const { config, setLLMConfig, updateConfig } = useConfigStore();
  const mcpServers = config.mcp?.servers || {};
  const [activeTab, setActiveTab] = useState<'config' | 'agents'>('config');

  if (!isOpen) return null;

  return (
    <aside className="w-80 h-full bg-[var(--bg-secondary)] border-l border-[var(--border)] flex flex-col animate-slide-in-right shrink-0">
      {/* Tabs Header */}
      <div className="flex border-b border-[var(--border)] bg-[var(--bg)]/30">
        <button 
          onClick={() => setActiveTab('config')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'config' ? 'text-[var(--accent)] border-b-2 border-[var(--accent)] bg-[var(--bg)]/50' : 'text-[var(--text)] opacity-50 hover:opacity-80'}`}
        >
          Config
        </button>
        <button 
          onClick={() => setActiveTab('agents')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'agents' ? 'text-[var(--accent)] border-b-2 border-[var(--accent)] bg-[var(--bg)]/50' : 'text-[var(--text)] opacity-50 hover:opacity-80'}`}
        >
          Agents
        </button>
      </div>

      <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
        {activeTab === 'config' ? (
          <div className="animate-in fade-in slide-in-from-left-2 duration-300">
            {/* LLM Configuration */}
            <SidebarSection title="Model Parameters">
              <Slider 
                label="Temperature" 
                value={config.llm.temperature ?? 0.7} 
                min={0} max={2} step={0.1} 
                onChange={(v) => setLLMConfig({ temperature: v })} 
              />
              <Slider 
                label="Max Tokens" 
                value={config.llm.maxTokens ?? 2048} 
                min={1} max={8192} step={64} 
                onChange={(v) => setLLMConfig({ maxTokens: v })} 
              />
            </SidebarSection>

            <hr className="border-[var(--border)] mb-6 opacity-30" />

            {/* Active Tools */}
            <SidebarSection title="Active Tools (MCP)">
              <div className="space-y-2">
                {Object.entries(mcpServers).map(([id, server]) => (
                  <div 
                    key={id} 
                    className={`flex items-center justify-between p-2.5 bg-[var(--bg)] rounded-lg border transition-all hover:border-[var(--accent)]/30 group ${server.enabled ? 'border-[var(--border)]' : 'border-dashed border-[var(--border)] opacity-60'}`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${server.enabled ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-gray-400'}`} />
                      <span className="truncate text-[11px] text-[var(--text-h)] font-semibold group-hover:text-[var(--accent)] transition-colors">{server.name}</span>
                    </div>
                    <div className="text-[9px] text-[var(--text)] opacity-40 font-mono uppercase">{server.type}</div>
                  </div>
                ))}
                {Object.keys(mcpServers).length === 0 && (
                  <div className="text-[10px] text-[var(--text)] opacity-50 italic text-center py-4 bg-[var(--bg)]/50 rounded-lg border border-dashed border-[var(--border)]">
                    No MCP servers connected
                  </div>
                )}
              </div>
            </SidebarSection>
          </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-right-2 duration-300">
            <AgentsSection />
          </div>
        )}
      </div>

      {/* Footer info */}
      <div className="p-3 border-t border-[var(--border)] bg-[var(--bg)]/50 text-[9px] text-[var(--text)] opacity-40 flex justify-between">
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
          <span>Connected</span>
        </div>
        <span>v1.0.0</span>
      </div>
    </aside>
  );
}
```

- [ ] **Step 3: Verify the file compiles**

Run: `cd frontend && npx tsc --noEmit`
Expected: No TypeScript errors

- [ ] **Step 4: Commit**

```bash
git add frontend/src/components/RightSidebar.tsx
git commit -m "refactor: remove hardcoded Workspace tab from RightSidebar"
```

---

### Task 10: Remove Hardcoded file MCP Server from config.ts

**Files:**
- Modify: `backend/src/config.ts:23-33`

- [ ] **Step 1: Edit config.ts to remove hardcoded values**

Change `defaultConfig` to remove the `file` server and `openDirectory`:

```typescript
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..');
const CONFIG_PATH = join(PROJECT_ROOT, 'config.json');

import type { AppConfig, LLMConfig, ProviderConfig, ExtensionsConfig, UIConfig, MCPServer, MCPConfig } from '../../shared/types/index.js';

export const defaultConfig: AppConfig = {
  llm: { 
    provider: 'openai', 
    model: 'gpt-4o', 
    baseUrl: 'https://api.openai.com/v1',
    systemPrompt: 'You are a helpful assistant.',
    temperature: 0.7,
    maxTokens: 2048
  },
  extensions: { enabled: [], disabled: [] },
  ui: { theme: 'dark', language: 'en' },
  providers: {},
  mcp: { 
    servers: {}
  }
};
```

(Remove `openDirectory: process.cwd()` from the default config - it's not part of AppConfig type anyway)

- [ ] **Step 2: Verify config.ts compiles**

Run: `cd backend && npx tsc --noEmit`
Expected: No TypeScript errors (or only the expected ones about openDirectory not being in AppConfig)

- [ ] **Step 3: Commit**

```bash
git add backend/src/config.ts
git commit -m "refactor: remove hardcoded file MCP server and openDirectory from config"
```

---

### Task 11: Clean config.json

**Files:**
- Modify: `config.json:48-58,61`

- [ ] **Step 1: Edit config.json to remove file server and openDirectory**

Remove the `file` entry from `mcp.servers` and the `openDirectory` field:

```json
{
  "llm": {
    "provider": "openai",
    "model": "gpt-5-mini",
    "apiKey": "",
    "baseUrl": "http://localhost:8080/",
    "systemPrompt": "da respuestas cortas",
    "temperature": 0.7,
    "maxTokens": 2048
  },
  "extensions": {
    "enabled": [],
    "disabled": []
  },
  "ui": {
    "theme": "light",
    "language": "en"
  },
  "providers": {},
  "mcp": {
    "servers": {
      "websearch": {
        "type": "remote",
        "name": "websearch",
        "url": "https://mcp.exa.ai/mcp",
        "enabled": true
      },
      "memory": {
        "type": "local",
        "name": "memory",
        "command": [
          "npx",
          "-y",
          "@modelcontextprotocol/server-memory"
        ],
        "enabled": true
      },
      "pageindex": {
        "type": "local",
        "name": "pageIndex",
        "command": [
          "npx",
          "-y",
          "@pageindex/mcp"
        ],
        "enabled": false
      }
    }
  }
}
```

- [ ] **Step 2: Validate JSON**

Run: `node -e "console.log(JSON.parse(require('fs').readFileSync('config.json', 'utf-8')))"`
Expected: Valid JSON output without `file` server or `openDirectory`

- [ ] **Step 3: Commit**

```bash
git add config.json
git commit -m "refactor: remove file MCP server and openDirectory from config.json"
```

---

### Task 12: Add Navigation Link to Extensions Page

**Files:**
- Modify: `frontend/src/App.tsx` (optional: add quick link to workspace)

- [ ] **Step 1: (Optional) Add workspace shortcut to sidebar**

If you want a quick way to access Workspace, modify `frontend/src/components/SideBarHistory.tsx` to add a workspace icon button.

This step is optional - the workspace will be accessible via the Extensions page at `/extensions/workspace`.

- [ ] **Step 2: Commit (if changes made)**

```bash
git add frontend/src/
git commit -m "feat: add workspace navigation shortcut"
```

---

### Task 13: Build and Test Extension

**Files:**
- All extension files

- [ ] **Step 1: Install dependencies**

Run: `cd extensions/workspace && npm install`
Expected: Dependencies installed

- [ ] **Step 2: Build the extension**

Run: `cd extensions/workspace && npm run build`
Expected: Build succeeds, output in `dist/`

- [ ] **Step 3: Start the backend to test extension discovery**

Run: `cd backend && npm run dev`
Expected: Backend starts, discovers workspace extension

- [ ] **Step 4: Verify extension is listed**

Open browser to `http://localhost:3000/extensions`
Expected: Workspace extension is listed and can be enabled

- [ ] **Step 5: Test the extension UI**

Navigate to `http://localhost:3000/extensions/workspace`
Expected: Workspace UI loads in iframe with file explorer

- [ ] **Step 6: Verify MCP server starts**

When extension is enabled, check logs for:
Expected: `[Workspace] Starting filesystem MCP server for: <workspace-dir>`

- [ ] **Step 7: Final commit of build output**

```bash
git add extensions/workspace/dist/
git commit -m "build: add workspace extension build output"
```

---

## Self-Review Checklist

**1. Spec coverage:**
- [x] Workspace tab extracted to extension: Task 1-8
- [x] Backend with MCP filesystem server: Task 3
- [x] Hardcoded references removed from config.ts: Task 10
- [x] Hardcoded references removed from RightSidebar.tsx: Task 9
- [x] config.json cleaned: Task 11

**2. Placeholder scan:**
- No "TODO", "TBD", or "implement later" found
- All code blocks contain complete, copy-pasteable code
- All file paths are exact

**3. Type consistency:**
- `FileInfo` interface matches between components
- `FolderPickerModalProps` properly typed
- All imports reference correct paths

---

Plan complete and saved to `docs/superpowers/plans/2026-04-28-workspace-extension.md`. Two execution options:

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?