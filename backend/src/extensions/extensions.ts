import { readdirSync, readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import path from 'path';
import { fileURLToPath } from 'url';
import { ChildProcess, spawn } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const EXTENSIONS_DIR = path.resolve(process.cwd(), '../extensions');

export interface Extension {
  id: string;
  name: string;
  description: string;
  version: string;
  enabled: boolean;
  state: ExtensionState;
  folderName: string;
}

export type ExtensionState = 'discover' | 'validate' | 'load' | 'enable' | 'disable' | 'unload' | 'error';

export interface ExtensionManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author?: string;
  enabled: boolean;
  dependencies?: string[];
  entry?: string;
  devUrl?: string;
  start?: string;
  ui?: {
    route: string;
    title: string;
  };
}

const extensions = new Map<string, Extension>();
const extensionProcesses = new Map<string, ChildProcess>();

export function discoverExtensions(): Extension[] {
  try {
    extensions.clear();
    if (!existsSync(EXTENSIONS_DIR)) {
      return [];
    }
    const dirs = readdirSync(EXTENSIONS_DIR, { withFileTypes: true });
    for (const dir of dirs) {
      if (!dir.isDirectory()) continue;
      const manifestPath = join(EXTENSIONS_DIR, dir.name, 'manifest.json');
      if (!existsSync(manifestPath)) continue;
      try {
        const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as ExtensionManifest;
        extensions.set(manifest.id, {
          id: manifest.id,
          name: manifest.name,
          description: manifest.description,
          version: manifest.version,
          enabled: manifest.enabled ?? false,
          state: 'discover',
          folderName: dir.name
        });
      } catch {
        // Skip invalid extensions
      }
    }
  } catch {
    // Directory doesn't exist
  }
  return Array.from(extensions.values());
}

export function getExtensions(): Extension[] {
  return Array.from(extensions.values());
}

export function getExtension(id: string): Extension | undefined {
  return extensions.get(id);
}

export async function enableExtension(id: string): Promise<void> {
  const ext = extensions.get(id);
  if (!ext) throw new Error(`Extension ${id} not found`);
  ext.enabled = true;
  ext.state = 'enable';
  await startExtension(id);
}

export async function disableExtension(id: string): Promise<void> {
  const ext = extensions.get(id);
  if (!ext) throw new Error(`Extension ${id} not found`);
  ext.enabled = false;
  ext.state = 'disable';
  await stopExtension(id);
}

export async function startExtension(id: string): Promise<void> {
  const ext = extensions.get(id);
  if (!ext) return;

  const manifest = getExtensionManifest(id);
  if (!manifest || !manifest.start) return;

  // Stop if already running
  if (extensionProcesses.has(id)) {
    await stopExtension(id);
  }

  const [cmd, ...args] = manifest.start.split(' ');
  const cwd = path.join(EXTENSIONS_DIR, ext.folderName || id);

  console.log(`[Extensions] Starting ${id}: ${manifest.start} in ${cwd}`);
  
  const proc = spawn(cmd, args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    shell: true
  });

  proc.on('error', (err) => {
    console.error(`[Extensions] Error starting ${id}:`, err);
    ext.state = 'error';
  });

  proc.on('exit', (code) => {
    console.log(`[Extensions] ${id} exited with code ${code}`);
    extensionProcesses.delete(id);
    if (ext.enabled && code !== 0 && code !== null) {
      ext.state = 'error';
    }
  });

  extensionProcesses.set(id, proc);
}

export async function stopExtension(id: string): Promise<void> {
  const proc = extensionProcesses.get(id);
  if (proc) {
    console.log(`[Extensions] Stopping ${id}...`);
    proc.kill();
    extensionProcesses.delete(id);
  }
}

export async function restartExtension(id: string): Promise<void> {
  await stopExtension(id);
  // Wait a bit for process cleanup
  await new Promise(resolve => setTimeout(resolve, 500));
  await startExtension(id);
}

export function getExtensionManifest(id: string): ExtensionManifest | undefined {
  const ext = extensions.get(id);
  const folder = ext ? ext.folderName : id;
  const manifestPath = join(EXTENSIONS_DIR, folder, 'manifest.json');
  if (!existsSync(manifestPath)) return undefined;
  return JSON.parse(readFileSync(manifestPath, 'utf-8'));
}

export default { discoverExtensions, getExtensions, getExtension, enableExtension, disableExtension, getExtensionManifest, restartExtension };