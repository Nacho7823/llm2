# ModLM Extension Protocol Specification

## 1. Overview

ModLM is an extensible chat application powered by LLMs with support for user-defined extensions. Extensions are pluggable modules that run in the same process as the backend, providing:
- **Tools**: Capabilities exposed to the LLM via MCP protocol
- **UI**: React components rendered in dedicated pages
- **Config**: Customizable settings via JSON Schema

## 2. Architecture

```
app/
├── frontend/           # React + Vite + TypeScript
│   ├── components/   # Shared UI components
│   ├── pages/      # Page components
│   ├── hooks/      # Custom hooks
│   ├── services/   # API services
│   ├── store/     # Zustand stores
│   └── App.tsx
├── backend/          # Fastify + TypeScript
│   ├── apis/      # REST endpoints
│   ├── llms/      # LLM integration
│   ├── extensions/ # Extension manager
│   └── config.ts
├── extensions/       # Extension plugins (loaded at runtime)
│   └── */
├── shared/          # Shared types
│   └── types/
└── package.json
```

## 3. Extension Structure

```
extensions/
└── my-extension/
    ├── manifest.json      # Extension metadata
    ├── package.json    # Dependencies (optional)
    └── src/
        ├── index.ts   # Entry point
        ├── tools.ts  # MCP tools
        ├── ui/
        │   └── Page.tsx  # React component
        └── config.ts # Config schema
```

### 3.1 manifest.json

```json
{
  "id": "unique-extension-id",
  "name": "Human Readable Name",
  "version": "1.0.0",
  "description": "What this extension does",
  "author": "Author Name",
  "enabled": true,
  "dependencies": ["filesystem", "bash"],
  "config": {
    "schema": { "type": "object" },
    "defaults": {}
  },
  "ui": {
    "route": "/extensions/unique-extension-id",
    "title": "Extension Page Title"
  },
  "mcp": {
    "version": "1.0.0"
  }
}
```

### 3.2 Entry Point (index.ts)

```typescript
import type { ExtensionManifest, ExtensionExports } from '../../shared/types';
import { manifest } from './manifest.json';
import { createTools } from './tools';
import { Page } from './ui/Page';
import { configSchema } from './config';

export const extension: ExtensionExports = {
  manifest,
  createTools,
  Page,
  configSchema,
};

export default extension;
```

## 4. Extension Context API

Extensions have access to core services via the `ExtensionContext`:

```typescript
interface ExtensionContext {
  // File system operations
  filesystem: {
    read(path: string): Promise<string>;
    write(path: string, content: string): Promise<void>;
    exists(path: string): Promise<boolean>;
    list(dir: string): Promise<string[]>;
  };

  // Shell execution
  bash: {
    exec(command: string): Promise<{ stdout: string; stderr: string; exitCode: number }>;
  };

  // LLM for sub-agents
  llm: {
    chat(messages: Message[]): Promise<string>;
    streamChat(messages: Message[], onChunk: (chunk: string) => void): Promise<void>;
  };

  // Event bus for internal communication
  events: {
    emit(event: string, data: unknown): void;
    on(event: string, handler: (data: unknown) => void): void;
    off(event: string, handler: (data: unknown) => void): void;
  };

  // Logger
  logger: {
    info(msg: string, ...args: unknown[]): void;
    warn(msg: string, ...args: unknown[]): void;
    error(msg: string, ...args: unknown[]): void;
    debug(msg: string, ...args: unknown[]): void;
  };

  // Config
  config: {
    get(key: string): unknown;
    set(key: string, value: unknown): void;
  };

  // Extension info
  extension: {
    id: string;
    version: string;
  };
}
```

## 5. Extension Lifecycle

| Stage | Method | Description |
|-------|--------|------------|
| Discover | - | Scan extensions/ directory |
| Validate | validateManifest() | Verify manifest.json schema |
| Load | loadDependencies() | Load npm packages if present |
| Register | registerTools() | Register MCP tools |
| Enable | enable() | Activate extension |
| Disable | disable() | Deactivate without unload |
| Unload | unload() | Full cleanup |

### 5.1 Lifecycle Events

```typescript
type ExtensionLifecycleEvent =
  | 'discover'
  | 'validate'
  | 'load'
  | 'enable'
  | 'disable'
  | 'unload'
  | 'error';
```

## 6. MCP Integration

Extensions expose tools via MCP protocol:

```typescript
import { McpServer, StdioServerTransport } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';

export function createTools(ctx: ExtensionContext) {
  const server = new McpServer({
    name: 'my-extension',
    version: '1.0.0'
  });

  server.registerTool(
    'myTool',
    {
      description: 'Does something useful',
      inputSchema: z.object({
        param1: z.string(),
        param2: z.number()
      })
    },
    async ({ param1, param2 }, ctx) => {
      // Use ExtensionContext here
      const result = await ctx.bash.exec(`echo ${param1}`);
      return {
        content: [{
          type: 'text' as const,
          text: result.stdout
        }]
      };
    }
  );

  return server;
}
```

## 7. Frontend Integration

### 7.1 Extension Registration

Extensions register their UI components at runtime:

```typescript
// In extension's ui/Page.tsx
import { useExtensionBridge } from '@modlm/extensions';

function MyExtensionPage() {
  const { useEvents, useConfig } = useExtensionBridge();

  const config = useConfig('my-extension');
  const events = useEvents();

  useEvents().on('update', (data) => {
    console.log('Received:', data);
  });

  return <div>My Extension UI</div>;
}
```

### 7.2 Router Integration

```typescript
// frontend/src/App.tsx
import { Route, Switch } from 'react-router-dom';
import { useExtensionStore } from './store/extensionsStore';

function App() {
  const extensions = useExtensionStore(s => s.extensions);

  return (
    <Switch>
      <Route path="/extensions/:id" component={ExtensionRouter} />
      {extensions
        .filter(e => e.enabled && e.ui)
        .map(e => (
          <Route
            key={e.id}
            path={e.ui.route}
            component={e.ui.component}
          />
        ))}
    </Switch>
  );
}
```

## 8. Shared Types

### 8.1 Extension Manifest

```typescript
interface ExtensionManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author?: string;
  enabled: boolean;
  dependencies?: string[];
  config?: ExtensionConfig;
  ui?: ExtensionUI;
  mcp?: MCPConfig;
}

interface ExtensionConfig {
  schema: JSONSchema7;
  defaults: Record<string, unknown>;
}

interface ExtensionUI {
  route: string;
  title: string;
}

interface MCPConfig {
  version: string;
}
```

### 8.2 Extension Exports

```typescript
interface ExtensionExports {
  manifest: ExtensionManifest;
  createTools: (ctx: ExtensionContext) => McpServer;
  Page?: React.FC<ExtensionPageProps>;
  configSchema?: z.ZodSchema;
}
```

### 8.3 Extension Context Type

```typescript
interface ExtensionContext {
  filesystem: FilesystemAPI;
  bash: BashAPI;
  llm: LLMAPI;
  events: EventBus;
  logger: Logger;
  config: ConfigAPI;
  extension: ExtensionInfo;
}
```

## 9. Error Handling

### 9.1 Extension Errors

```typescript
interface ExtensionError {
  code: string;
  message: string;
  extensionId: string;
  stack?: string;
  recoverable: boolean;
}
```

### 9.2 Error Recovery

```typescript
// Extensions run in try-catch wrapper
try {
  await extension.enable();
} catch (error) {
  logger.error(`Failed to enable ${extension.id}`, error);
  if (!error.recoverable) {
    await extension.unload();
  }
}
```

## 10. Security Considerations

### 10.1 Sandboxed APIs

Extensions receive **proxied** APIs, not direct access:

```typescript
// Forbidden direct access
fs.readFileSync()  // ❌
child_process.execSync()  // ❌

// Use context instead
ctx.filesystem.read()  // ✅
ctx.bash.exec()  // ✅
```

### 10.2 Allowlist

Core can whitelist/blacklist operations:

```typescript
const ALLOWED_COMMANDS = ['git', 'npm', 'pnpm'];
const DENIED_PATHS = ['/etc', '/.ssh', '**/node_modules/**'];
```

## 11. API Reference

### 11.1 Filesystem API

```typescript
interface FilesystemAPI {
  read(path: string): Promise<string>;
  write(path: string, content: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  list(dir: string): Promise<string[]>;
  mkdir(dir: string): Promise<void>;
  rm(path: string): Promise<void>;
  stat(path: string): Promise<FileStat>;
}
```

### 11.2 Bash API

```typescript
interface BashAPI {
  exec(command: string, options?: ExecOptions): Promise<ExecResult>;
  spawn(command: string, args: string[], onData: (data: string) => void): void;
}
```

### 11.3 LLM API

```typescript
interface LLMAPI {
  chat(messages: Message[], options?: ChatOptions): Promise<string>;
  streamChat(messages: Message[], onChunk: (chunk: string) => void): Promise<void>;
}
```

## 12. Example Extensions

### 12.1 GitDiffViewer

```json
{
  "id": "gitdiffviewer",
  "name": "Git Diff Viewer",
  "version": "1.0.0",
  "description": "View git diffs between branches or commits",
  "dependencies": ["filesystem", "bash"],
  "ui": {
    "route": "/extensions/gitdiffviewer",
    "title": "Git Diff Viewer"
  }
}
```

### 12.2 SubagentFlows

```json
{
  "id": "subagentflows",
  "name": "Sub-agent Flows",
  "version": "1.0.0",
  "description": "Create and manage sub-agent workflows",
  "dependencies": ["llm"],
  "ui": {
    "route": "/extensions/subagentflows",
    "title": "Sub-agent Flows"
  }
}
```

## 13. Migration Notes

- Extensions are loaded from `extensions/` folder
- MCP version 1.0.0 compatible
- No network communication between extensions and core (direct calls)
- React components rendered via dynamic import

## 14. Changelog

| Version | Changes |
|---------|---------|
| 1.0.0 | Initial specification |