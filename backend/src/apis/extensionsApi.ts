import type { FastifyInstance } from 'fastify';
import path from 'path';
import fastifyStatic from '@fastify/static';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import { exec } from 'child_process';
import { promisify } from 'util';
import { chat } from '../llms/llm.js';
import {
  discoverExtensions,
  getExtensions,
  enableExtension,
  disableExtension,
  getExtensionManifest,
} from '../extensions/extensions.js';
import { getMCPToolsForLLM, executeMCPTool } from './mcpApi.js';

const execAsync = promisify(exec);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const EXTENSIONS_ROOT = path.resolve(__dirname, '../../../extensions');

const DEV_MODE = process.env.NODE_ENV !== 'production';

export function registerExtensionsApi(fastify: FastifyInstance): void {
  // Discovery on startup
  discoverExtensions();

  // Register static file serving for extensions
  fastify.register(fastifyStatic, {
    root: EXTENSIONS_ROOT,
    prefix: '/api/extensions-static/',
    decorateReply: false
  });

  fastify.get('/api/extensions', async () => {
    return { extensions: getExtensions() };
  });

  fastify.get<{ Params: { id: string } }>('/api/extensions/:id', async (request) => {
    const { id } = request.params;
    const ext = getExtensions().find(e => e.id === id);
    if (!ext) {
      throw new Error(`Extension ${id} not found`);
    }
    return ext;
  });

  fastify.get<{ Params: { id: string } }>('/api/extensions/:id/manifest', async (request) => {
    const { id } = request.params;
    const manifest = getExtensionManifest(id);
    if (!manifest) {
      throw new Error(`Extension ${id} not found`);
    }
    return manifest;
  });

  fastify.post<{ Params: { id: string } }>('/api/extensions/:id/enable', async (request) => {
    const { id } = request.params;
    await enableExtension(id);
    return { success: true };
  });

  fastify.post<{ Params: { id: string } }>('/api/extensions/:id/disable', async (request) => {
    const { id } = request.params;
    await disableExtension(id);
    return { success: true };
  });

  fastify.post('/api/extensions/reload', async () => {
    discoverExtensions();
    return { extensions: getExtensions() };
  });

  fastify.get<{ Params: { id: string } }>('/api/extensions/:id/url', async (request) => {
    const { id } = request.params;
    const manifest = getExtensionManifest(id);
    if (!manifest) {
      throw new Error(`Extension ${id} not found`);
    }

    const ext = getExtensions().find(e => e.id === id);
    if (!ext?.enabled) {
      throw new Error(`Extension ${id} is not enabled`);
    }

    if (DEV_MODE && process.env.USE_DEV_SERVER === 'true') {
      return { url: `http://localhost:5174` };
    }

    return { url: `/api/extensions-static/${id}/dist/index.html` };
  });

  // API Bridge for extensions
  fastify.post<{ Params: { id: string }; Body: { method: string; args: any } }>(
    '/api/extensions/:id/call',
    async (request) => {
      const { id } = request.params;
      const { method, args } = request.body;

      const ext = getExtensions().find(e => e.id === id);
      if (!ext?.enabled) {
        throw new Error(`Extension ${id} is not enabled`);
      }

      const [module, action] = method.split('.');

      switch (module) {
        case 'filesystem':
          return handleFilesystemCall(action, args);
        case 'bash':
          return handleBashCall(action, args);
        case 'llm':
          return handleLLMCall(action, args);
        case 'mcp':
          return handleMCPCall(action, args);
        default:
          throw new Error(`Unknown API module: ${module}`);
      }
    }
  );
}

async function handleFilesystemCall(action: string, args: any) {
  const rootDir = process.cwd();
  const safePath = (p: string) => {
    const resolved = path.resolve(rootDir, p);
    if (!resolved.startsWith(rootDir)) {
      throw new Error('Access denied: path outside project root');
    }
    return resolved;
  };

  switch (action) {
    case 'read':
      return { result: await fs.readFile(safePath(args.path), 'utf-8') };
    case 'write':
      await fs.writeFile(safePath(args.path), args.content, 'utf-8');
      return { success: true };
    case 'list':
      return { result: await fs.readdir(safePath(args.path || '.')) };
    case 'exists':
      try {
        await fs.access(safePath(args.path));
        return { result: true };
      } catch {
        return { result: false };
      }
    default:
      throw new Error(`Unknown filesystem action: ${action}`);
  }
}

async function handleBashCall(action: string, args: any) {
  switch (action) {
    case 'exec':
      const { stdout, stderr } = await execAsync(args.command);
      return { result: { stdout, stderr } };
    default:
      throw new Error(`Unknown bash action: ${action}`);
  }
}

async function handleLLMCall(action: string, args: any) {
  switch (action) {
    case 'chat':
      // console.log('[ExtensionsAPI] Handling LLM chat call:', JSON.stringify(args, null, 2));
      const response = await chat({
        messages: args.messages,
        config: args.config || {}
      });
      // console.log('[ExtensionsAPI] LLM Response type:', typeof response);
      return { result: { text: response } };
    default:
      throw new Error(`Unknown LLM action: ${action}`);
  }
}

async function handleMCPCall(action: string, args: any) {
  switch (action) {
    case 'listTools':
      const tools = await getMCPToolsForLLM();
      return { result: { tools } };
    case 'callTool':
      const response = await executeMCPTool(args.toolName, args.arguments || {});
      return { result: response };
    default:
      throw new Error(`Unknown MCP action: ${action}`);
  }
}
