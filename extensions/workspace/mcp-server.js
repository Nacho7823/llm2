import http from 'http';
import { readFileSync, writeFileSync, statSync, existsSync, appendFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import path from 'path';
import { z } from 'zod';
import fs from 'fs/promises';
import { randomUUID } from 'node:crypto';

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

import {
  setAllowedDirectories,
  getAllowedDirectories,
  validatePath,
  getFileStats,
  readFileContent,
  formatSize
} from "@modelcontextprotocol/server-filesystem/dist/lib.js";
import { normalizePath, expandHome } from "@modelcontextprotocol/server-filesystem/dist/path-utils.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const WORKDIR_FILE = join(__dirname, 'workspace-dir.json');
const LOG_FILE = join(__dirname, 'mcp-server.log');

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
function logDebug(message) { log('DEBUG', message); }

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

class FilesystemServer {
  constructor(workspaceDir) {
    this.workspaceDir = workspaceDir;
    this.server = null;
    this.transport = null;
  }

  async start() {
    setAllowedDirectories([this.workspaceDir]);
    
    this.server = new McpServer({
      name: "secure-filesystem-server",
      version: "0.2.0"
    }, {
      capabilities: { tools: {}, logging: {} }
    });
    
    this.registerTools();
    
    this.transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID()
    });
    
    await this.server.connect(this.transport);
    logInfo(`MCP Server started with workspace: ${this.workspaceDir}`);
  }

  registerTools() {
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

    this.server.registerTool("read_text_file", {
      title: "Read Text File",
      description: "Read the complete contents of a file from the file system as text.",
      inputSchema: { path: z.string(), head: z.number().optional(), tail: z.number().optional() },
      outputSchema: { content: z.string() },
      annotations: { readOnlyHint: true }
    }, async ({ path: filePath, head, tail }) => {
      const validPath = await validatePath(filePath);
      let content;
      if (tail) {
        const lines = (await fs.readFile(validPath, 'utf-8')).split('\n');
        content = lines.slice(-tail).join('\n');
      } else if (head) {
        const lines = (await fs.readFile(validPath, 'utf-8')).split('\n');
        content = lines.slice(0, head).join('\n');
      } else {
        content = await fs.readFile(validPath, 'utf-8');
      }
      return { content: [{ type: "text", text: content }] };
    });

    this.server.registerTool("get_file_info", {
      title: "Get File Info",
      description: "Get information about a file or directory.",
      inputSchema: { path: z.string() },
      outputSchema: z.object({
        size: z.string(),
        created: z.string(),
        modified: z.string(),
        isDirectory: z.boolean()
      }),
      annotations: { readOnlyHint: true }
    }, async ({ path: filePath }) => {
      const validPath = await validatePath(filePath);
      const stats = await fs.stat(validPath);
      return {
        size: formatSize(stats.size),
        created: stats.birthtime.toISOString(),
        modified: stats.mtime.toISOString(),
        isDirectory: stats.isDirectory()
      };
    });
  }

  setWorkspace(newDir) {
    this.workspaceDir = newDir;
    setAllowedDirectories([newDir]);
    logInfo(`Workspace changed to: ${newDir}`);
  }
}

let currentWorkspace = getWorkspaceDir();
let fsServer = null;
let fsProcess = null;
let requestId = 1;

function startFilesystemProcess(workspaceDir) {
  if (fsProcess) {
    fsProcess.kill();
    fsProcess = null;
  }

  const serverPath = join(__dirname, 'node_modules/@modelcontextprotocol/server-filesystem/dist/index.js');
  
  logInfo(`Starting filesystem process for: ${workspaceDir}`);

  fsProcess = spawn('node', [serverPath, workspaceDir], {
    stdio: ['pipe', 'pipe', 'pipe']
  });

  fsProcess.stdout.on('data', (data) => {
    logDebug(`stdout: ${data.toString()}`);
  });

  fsProcess.stderr.on('data', (data) => {
    logDebug(`stderr: ${data.toString()}`);
  });

  fsProcess.on('exit', (code) => {
    logInfo(`Filesystem process exited with code ${code}`);
    fsProcess = null;
  });

  fsProcess.on('error', (err) => {
    logError(`Filesystem process error: ${err.message}`);
    fsProcess = null;
  });

  return new Promise((resolve, reject) => {
    const checkReady = () => {
      if (fsProcess && fsProcess.pid) {
        resolve(fsProcess);
      }
    };
    
    setTimeout(() => {
      checkReady();
    }, 500);
  });
}

function sendJsonRpc(method, params = {}) {
  return new Promise((resolve, reject) => {
    if (!fsProcess) {
      reject(new Error('Filesystem process not running'));
      return;
    }

    const id = requestId++;
    const request = JSON.stringify({
      jsonrpc: '2.0',
      id,
      method,
      params
    });

    let responseData = '';
    
    const onData = (chunk) => {
      responseData += chunk.toString();
      try {
        const response = JSON.parse(responseData);
        if (response.id === id) {
          fsProcess.stdout.removeListener('data', onData);
          resolve(response);
        }
      } catch (e) {
        // Continue accumulating
      }
    };

    fsProcess.stdout.on('data', onData);
    fsProcess.stdin.write(request + '\n');

    setTimeout(() => {
      fsProcess.stdout.removeListener('data', onData);
      reject(new Error('Timeout waiting for response'));
    }, 5000);
  });
}

async function initializeClient() {
  try {
    await startFilesystemProcess(currentWorkspace);
    
    const initResponse = await sendJsonRpc('initialize', {
      protocolVersion: '2025-11-25',
      capabilities: {},
      clientInfo: { name: 'workspace-mcp', version: '1.0.0' }
    });
    
    try {
      await sendJsonRpc('notifications/initialized');
    } catch (e) {
      // Some servers don't support this
    }
    logInfo(`Initialized with workspace: ${currentWorkspace}`);
  } catch (err) {
    logError(`Failed to initialize: ${err.message}`);
  }
}

const server = http.createServer(async (req, res) => {
  logInfo(`HTTP ${req.method} ${req.url}`);
  
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Mcp-Session-Id');
  
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 
      status: fsProcess ? 'ok' : 'initializing', 
      workspace: currentWorkspace,
      isRestarting 
    }));
    return;
  }

  // REST API: get-directory
  if (req.method === 'GET' && req.url.startsWith('/api/workspace/workspace-extension/get-directory')) {
    logInfo('Handling get-directory request');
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
      const { path } = JSON.parse(body);
      const stats = statSync(path);
      if (!stats.isDirectory()) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Path is not a directory' }));
        return;
      }
      writeFileSync(WORKDIR_FILE, JSON.stringify({ workingDirectory: path }, null, 2));
      logInfo(`Saved working directory to: ${path}`);
      currentWorkspace = path;
      restartFilesystem(path);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, path }));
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
      const stats = statSync(targetPath);
      if (!stats.isDirectory()) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Path is not a directory' }));
        return;
      }
      const files = readdirSync(targetPath);
      const items = files.map(file => {
        const fullPath = join(targetPath, file);
        try {
          const fileStats = statSync(fullPath);
          return { name: file, path: fullPath, isDirectory: fileStats.isDirectory() };
        } catch (e) {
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

  if (req.method !== 'POST') {
    res.writeHead(405);
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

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
      try {
        const result = await sendJsonRpc('tools/list', {});
        res.writeHead(200);
        res.end(JSON.stringify({ jsonrpc: '2.0', id, result: result.result }));
      } catch (err) {
        logError(`tools/list failed: ${err.message}`);
        res.writeHead(500);
        res.end(JSON.stringify({ jsonrpc: '2.0', id, error: err.message }));
      }
      return;
    }
    
    if (method === 'tools/call') {
      try {
        logInfo(`Calling tool: ${params.name}`);
        const result = await sendJsonRpc('tools/call', { name: params.name, arguments: params.arguments });
        res.writeHead(200);
        res.end(JSON.stringify({ jsonrpc: '2.0', id, result: result.result }));
      } catch (err) {
        logError(`tools/call failed: ${err.message}`);
        res.writeHead(500);
        res.end(JSON.stringify({ jsonrpc: '2.0', id, error: err.message }));
      }
      return;
    }
    
    res.writeHead(404);
    res.end(JSON.stringify({ jsonrpc: '2.0', id, error: 'Method not found' }));
    
  } catch (err) {
    logError(`Request parsing failed: ${err.message}`);
    res.writeHead(400);
    res.end(JSON.stringify({ error: 'Invalid JSON' }));
  }
});

const PORT = process.env.MCP_SERVER_PORT || 3001;

server.listen(PORT, '0.0.0.0', () => {
  logInfo(`HTTP server running on http://0.0.0.0:${PORT}`);
  initializeClient();
});

import { watch } from 'fs';

let isRestarting = false;

function restartFilesystem(newDir) {
  if (isRestarting) return;
  isRestarting = true;
  
  logInfo(`Restarting filesystem for: ${newDir}`);
  currentWorkspace = newDir;
  
  startFilesystemProcess(newDir)
    .then(() => sendJsonRpc('initialize', {
      protocolVersion: '2025-11-25',
      capabilities: {},
      clientInfo: { name: 'workspace-mcp', version: '1.0.0' }
    }))
    .then(() => {
      try {
        return sendJsonRpc('notifications/initialized');
      } catch (e) {}
    })
    .then(() => {
      logInfo(`Client restarted successfully`);
    })
    .catch((err) => {
      logError(`Failed to restart: ${err.message}`);
      setTimeout(() => restartFilesystem(newDir), 1000);
    });
  
  setTimeout(() => {
    isRestarting = false;
  }, 3000);
}

try {
  watch(WORKDIR_FILE, (eventType) => {
    if (eventType === 'change') {
      const newDir = getWorkspaceDir();
      if (newDir !== currentWorkspace) {
        restartFilesystem(newDir);
      }
    }
  });
} catch (err) {
  logInfo(`No working directory file yet`);
}