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