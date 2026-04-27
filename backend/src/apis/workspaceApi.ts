import type { FastifyInstance } from 'fastify';
import type { FileInfo } from '../../../shared/types/index.js';
import { readdirSync, statSync } from 'fs';
import { join, basename } from 'path';
import { getConfig, updateConfigApp } from '../config.js';

export function registerWorkspaceApi(fastify: FastifyInstance): void {
  fastify.get('/api/workspace/files', async (request, reply) => {
    const { path } = request.query as { path?: string };
    const config = getConfig();
    const workspaceDir = path || config.openDirectory || process.cwd();

    try {
      const files = readdirSync(workspaceDir);
      const result: FileInfo[] = files.map(file => {
        const fullPath = join(workspaceDir, file);
        try {
          const stats = statSync(fullPath);
          return {
            name: file,
            path: fullPath,
            isDirectory: stats.isDirectory(),
            size: stats.size,
            updatedAt: stats.mtimeMs
          };
        } catch (e) {
          return {
            name: file,
            path: fullPath,
            isDirectory: false,
            size: 0,
            updatedAt: 0
          };
        }
      });

      return {
        currentPath: workspaceDir,
        parentPath: join(workspaceDir, '..'),
        files: result.sort((a, b) => {
          if (a.isDirectory === b.isDirectory) return a.name.localeCompare(b.name);
          return a.isDirectory ? -1 : 1;
        })
      };
    } catch (error) {
      reply.status(500);
      return { error: error instanceof Error ? error.message : 'Failed to read directory' };
    }
  });

  fastify.post<{ Body: { path: string } }>('/api/workspace/open', async (request, reply) => {
    const { path } = request.body;
    
    try {
      const stats = statSync(path);
      if (!stats.isDirectory()) {
        reply.status(400);
        return { error: 'Path is not a directory' };
      }

      updateConfigApp({ openDirectory: path });
      return { success: true, path };
    } catch (error) {
      reply.status(400);
      return { error: 'Invalid path' };
    }
  });
}
