import { Extension, ExtensionManifest, ExtensionState } from '../../../shared/types/index.js';
import { extensionRepository } from '../utils/ExtensionRepository.js';
import { extensionRunner } from '../utils/ExtensionRunner.js';

export class ExtensionService {
  private extensions = new Map<string, Extension>();

  public discover(): Extension[] {
    const discovered = extensionRepository.discover();
    
    // Sync with existing state (preserve runtime state like 'error')
    for (const ext of discovered) {
      const existing = this.extensions.get(ext.id);
      if (existing) {
        ext.state = existing.state;
      }
      this.extensions.set(ext.id, ext);
    }

    return Array.from(this.extensions.values());
  }

  public getAll(): Extension[] {
    if (this.extensions.size === 0) {
      return this.discover();
    }
    return Array.from(this.extensions.values());
  }

  public getById(id: string): Extension | undefined {
    return this.extensions.get(id);
  }

  public getManifest(id: string): ExtensionManifest | undefined {
    const ext = this.getById(id);
    if (!ext) return undefined;
    return extensionRepository.getManifest(ext.folderName);
  }

  public async enable(id: string): Promise<void> {
    const ext = this.getById(id);
    if (!ext) throw new Error(`Extension ${id} not found`);

    const manifest = this.getManifest(id);
    if (!manifest) throw new Error(`Manifest for ${id} not found`);

    ext.enabled = true;
    ext.state = 'enable';
    
    if (manifest.start) {
      await extensionRunner.start(ext, manifest);
    }
  }

  public async disable(id: string): Promise<void> {
    const ext = this.getById(id);
    if (!ext) throw new Error(`Extension ${id} not found`);

    ext.enabled = false;
    ext.state = 'disable';
    await extensionRunner.stop(id);
  }

  public async restart(id: string): Promise<void> {
    await this.disable(id);
    // Wait for cleanup
    await new Promise(resolve => setTimeout(resolve, 500));
    await this.enable(id);
  }

  public updateState(id: string, state: ExtensionState): void {
    const ext = this.getById(id);
    if (ext) {
      ext.state = state;
    }
  }
}

export const extensionService = new ExtensionService();
