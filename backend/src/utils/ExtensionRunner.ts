import { ChildProcess, spawn } from 'child_process';
import { join, resolve } from 'path';
import { Extension, ExtensionManifest } from 'shared/types/index.js';

const EXTENSIONS_DIR = resolve(process.cwd(), '../extensions');

export class ExtensionRunner {
  private processes = new Map<string, ChildProcess>();

  public async start(extension: Extension, manifest: ExtensionManifest): Promise<void> {
    if (!manifest.start) return;

    // Stop if already running
    if (this.processes.has(extension.id)) {
      await this.stop(extension.id);
    }

    const [cmd, ...args] = manifest.start.split(' ');
    const cwd = join(EXTENSIONS_DIR, extension.folderName);

    console.log(`[ExtensionRunner] Starting ${extension.id}: ${manifest.start} in ${cwd}`);
    
    const proc = spawn(cmd, args, {
      cwd,
      stdio: 'inherit',
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      shell: true
    });

    proc.on('error', (err) => {
      console.error(`[ExtensionRunner] Error starting ${extension.id}:`, err);
      extension.state = 'error';
    });

    proc.on('exit', (code) => {
      console.log(`[ExtensionRunner] ${extension.id} exited with code ${code}`);
      this.processes.delete(extension.id);
      if (extension.enabled && code !== 0 && code !== null) {
        extension.state = 'error';
      }
    });

    this.processes.set(extension.id, proc);
  }

  public async stop(id: string): Promise<void> {
    const proc = this.processes.get(id);
    if (proc) {
      console.log(`[ExtensionRunner] Stopping ${id}...`);
      proc.kill();
      this.processes.delete(id);
    }
  }

  public isRunning(id: string): boolean {
    return this.processes.has(id);
  }
}

export const extensionRunner = new ExtensionRunner();
