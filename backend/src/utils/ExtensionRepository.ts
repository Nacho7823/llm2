import { readdirSync, readFileSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import { Extension, ExtensionManifest } from 'shared/types/index.js';

const EXTENSIONS_DIR = resolve(process.cwd(), '../extensions');

export class ExtensionRepository {
  public discover(): Extension[] {
    const extensions: Extension[] = [];
    
    try {
      if (!existsSync(EXTENSIONS_DIR)) {
        return [];
      }

      const dirs = readdirSync(EXTENSIONS_DIR, { withFileTypes: true });
      for (const dir of dirs) {
        if (!dir.isDirectory()) continue;
        
        const manifest = this.getManifest(dir.name);
        if (!manifest) continue;

        extensions.push({
          id: manifest.id,
          name: manifest.name,
          description: manifest.description,
          version: manifest.version,
          enabled: manifest.enabled ?? false,
          state: 'discover',
          folderName: dir.name
        });
      }
    } catch (error) {
      console.error('[ExtensionRepository] Discovery error:', error);
    }

    return extensions;
  }

  public getManifest(folderName: string): ExtensionManifest | undefined {
    const manifestPath = join(EXTENSIONS_DIR, folderName, 'manifest.json');
    if (!existsSync(manifestPath)) return undefined;

    try {
      return JSON.parse(readFileSync(manifestPath, 'utf-8')) as ExtensionManifest;
    } catch (error) {
      console.error(`[ExtensionRepository] Error reading manifest for ${folderName}:`, error);
      return undefined;
    }
  }

  public getManifestById(id: string, folderNameHint?: string): ExtensionManifest | undefined {
    // If we have a folder name, it's faster
    if (folderNameHint) {
      const manifest = this.getManifest(folderNameHint);
      if (manifest && manifest.id === id) return manifest;
    }

    // Otherwise we have to scan (fallback)
    const extensions = this.discover();
    const ext = extensions.find(e => e.id === id);
    if (!ext) return undefined;
    
    return this.getManifest(ext.folderName);
  }
}

export const extensionRepository = new ExtensionRepository();
