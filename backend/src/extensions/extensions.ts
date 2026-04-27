import { readdirSync, readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const EXTENSIONS_DIR = path.resolve(process.cwd(), '../extensions');

export interface Extension {
  id: string;
  name: string;
  description: string;
  version: string;
  enabled: boolean;
  state: ExtensionState;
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
  ui?: {
    route: string;
    title: string;
  };
}

const extensions = new Map<string, Extension>();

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
          state: 'discover'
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
}

export async function disableExtension(id: string): Promise<void> {
  const ext = extensions.get(id);
  if (!ext) throw new Error(`Extension ${id} not found`);
  ext.enabled = false;
  ext.state = 'disable';
}

export function getExtensionManifest(id: string): ExtensionManifest | undefined {
  const manifestPath = join(EXTENSIONS_DIR, id, 'manifest.json');
  if (!existsSync(manifestPath)) return undefined;
  return JSON.parse(readFileSync(manifestPath, 'utf-8'));
}

export default { discoverExtensions, getExtensions, getExtension, enableExtension, disableExtension, getExtensionManifest };