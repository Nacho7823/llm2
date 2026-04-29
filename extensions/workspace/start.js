import { readFileSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const EXTENSIONS_DIR = __dirname;
const PROJECT_ROOT = resolve(EXTENSIONS_DIR, '../..');
const CONFIG_PATH = join(PROJECT_ROOT, 'config.json');

function getWorkspaceDir() {
  try {
    if (existsSync(CONFIG_PATH)) {
      const config = JSON.parse(readFileSync(CONFIG_PATH, 'utf-8'));
      if (config.openDirectory) return config.openDirectory;
    }
  } catch (err) {
    console.error('[Workspace] Error reading config:', err.message);
  }
  return PROJECT_ROOT;
}

async function registerMCPServer() {
  const apiUrl = process.env.API_URL || 'http://localhost:3000';
  const mcpPort = process.env.MCP_SERVER_PORT || 3001;
  const mcpUrl = `http://localhost:${mcpPort}`;

  const payload = {
    type: 'remote',
    name: 'Workspace Filesystem',
    url: mcpUrl,
    enabled: true
  };

  try {
    console.log(`[Workspace] Registering remote MCP server at: ${mcpUrl}`);
    const response = await fetch(`${apiUrl}/api/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const text = await response.text();
      console.error(`[Workspace] Failed to register MCP server: ${response.status} ${text}`);
      return;
    }

    const data = await response.json();
    console.log(`[Workspace] MCP server registered: ${data.id}`);
  } catch (err) {
    console.error('[Workspace] Error registering MCP server:', err.message);
  }
}

function startMCPServer() {
  const serverPath = join(EXTENSIONS_DIR, 'mcp-server.js');
  
  const child = spawn('node', [serverPath], {
    stdio: 'inherit',
    env: { ...process.env }
  });

  child.on('exit', (code) => {
    console.log(`[Workspace] MCP server exited with code ${code}`);
    process.exit(code);
  });

  return child;
}

async function waitForServer(url, timeout = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      await fetch(url, { method: 'HEAD' });
      return true;
    } catch {
      await new Promise(r => setTimeout(r, 500));
    }
  }
  return false;
}

const mcpProcess = startMCPServer();

const mcpPort = process.env.MCP_SERVER_PORT || 3001;
const mcpUrl = `http://localhost:${mcpPort}`;

console.log('[Workspace] Waiting for MCP server to be ready...');
const ready = await waitForServer(mcpUrl);

if (ready) {
  console.log('[Workspace] MCP server is ready, registering...');
  await registerMCPServer();
} else {
  console.error('[Workspace] MCP server failed to start');
  mcpProcess.kill();
  process.exit(1);
}

process.on('SIGINT', () => {
  console.log('[Workspace] Shutting down...');
  mcpProcess.kill();
  process.exit(0);
});