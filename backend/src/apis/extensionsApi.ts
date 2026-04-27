import type { FastifyInstance } from 'fastify';
import path from 'path';
import fastifyStatic from '@fastify/static';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import { exec } from 'child_process';
import { promisify } from 'util';
import { extensionService } from '../services/ExtensionService.js';
import { mcpService } from '../services/MCPService.js';

import { getConfig } from '../config.js';

const execAsync = promisify(exec);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const EXTENSIONS_ROOT = path.resolve(__dirname, '../../../extensions');

const DEV_MODE = process.env.NODE_ENV !== 'production';

export function registerExtensionsApi(fastify: FastifyInstance): void {
  // Discovery on startup
  extensionService.discover();

  // Register static file serving for extensions
  fastify.register(fastifyStatic, {
    root: EXTENSIONS_ROOT,
    prefix: '/api/extensions-static/',
    decorateReply: false
  });

  fastify.get('/api/extensions', async () => {
    return { extensions: extensionService.getAll() };
  });

  fastify.get<{ Params: { id: string } }>('/api/extensions/:id', async (request) => {
    const { id } = request.params;
    const ext = extensionService.getById(id);
    if (!ext) {
      throw new Error(`Extension ${id} not found`);
    }
    return ext;
  });

  fastify.get<{ Params: { id: string } }>('/api/extensions/:id/manifest', async (request) => {
    const { id } = request.params;
    const manifest = extensionService.getManifest(id);
    if (!manifest) {
      throw new Error(`Extension ${id} not found`);
    }
    return manifest;
  });

  fastify.post<{ Params: { id: string } }>('/api/extensions/:id/enable', async (request) => {
    const { id } = request.params;
    await extensionService.enable(id);
    return { success: true };
  });

  fastify.post<{ Params: { id: string } }>('/api/extensions/:id/disable', async (request) => {
    const { id } = request.params;
    await extensionService.disable(id);
    return { success: true };
  });

  fastify.post<{ Params: { id: string } }>('/api/extensions/:id/restart', async (request) => {
    const { id } = request.params;
    await extensionService.restart(id);
    return { success: true };
  });

  fastify.post('/api/extensions/reload', async () => {
    return { extensions: extensionService.discover() };
  });

  fastify.get<{ Params: { id: string } }>('/api/extensions/:id/url', async (request) => {
    const { id } = request.params;
    const manifest = extensionService.getManifest(id);
    const ext = extensionService.getById(id);

    if (!manifest || !ext) {
      throw new Error(`Extension ${id} not found`);
    }

    if (!ext.enabled) {
      throw new Error(`Extension ${id} is not enabled`);
    }

    if (DEV_MODE && manifest.devUrl) {
      return { url: manifest.devUrl };
    }

    const entry = manifest.entry || 'dist/index.html';
    return { url: `/api/extensions-static/${id}/${entry}` };
  });

  // API Bridge for extensions
  fastify.post<{ Params: { id: string }; Body: { method: string; args: any } }>(
    '/api/extensions/:id/call',
    async (request) => {
      const { id } = request.params;
      const { method, args } = request.body;

      const ext = extensionService.getById(id);
      if (!ext?.enabled) {
        throw new Error(`Extension ${id} is not enabled`);
      }

      const [module, action] = method.split('.');

      switch (module) {
        case 'filesystem':
          return handleFilesystemCall(action, args);
        case 'bash':
          return handleBashCall(action, args);
        case 'mcp':
          return handleMCPCall(action, args);
        case 'config':
          return handleConfigCall(action, args);
        default:
          throw new Error(`Unknown API module: ${module}. Note: 'llm' module is deprecated in favor of OpenAI proxy.`);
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
      const encoding = (args.encoding as BufferEncoding) || 'utf-8';
      await fs.writeFile(safePath(args.path), args.content, encoding);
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
    case 'getAbsolutePath':
      return { result: { path: safePath(args.path) } };
    case 'delete':
      await fs.unlink(safePath(args.path));
      return { success: true };
    case 'rename':
      await fs.rename(safePath(args.oldPath), safePath(args.newPath));
      return { success: true };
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

async function handleMCPCall(action: string, args: any) {
  switch (action) {
    case 'listTools':
      const tools = await mcpService.getToolsForLLM();
      return { result: { tools } };
    case 'callTool':
      const response = await mcpService.executeTool(args.toolName, args.arguments || {});
      return { result: response };
    default:
      throw new Error(`Unknown MCP action: ${action}`);
  }
}

async function handleConfigCall(action: string, args: any) {
  const config = getConfig();
  switch (action) {
    case 'get':
      return { result: config[args.key as keyof typeof config] };
    default:
      throw new Error(`Unknown config action: ${action}`);
  }
}
