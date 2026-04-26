import type { FastifyInstance } from 'fastify';
import {
  discoverExtensions,
  getExtensions,
  enableExtension,
  disableExtension,
  getExtensionManifest,
} from '../extensions/extensions.js';

export function registerExtensionsApi(fastify: FastifyInstance): void {
  fastify.get('/api/extensions', async () => {
    return { extensions: getExtensions() };
  });

  fastify.get<{ Params: { id: string } }>('/api/extensions/:id', async (request) => {
    const { id } = request.params;
    const ext = getExtensions().find(e => e.id === id);
    if (!ext) {
      throw new Error(`Extension ${id} not found`);
    }
    return ext;
  });

  fastify.get<{ Params: { id: string } }>('/api/extensions/:id/manifest', async (request) => {
    const { id } = request.params;
    const manifest = getExtensionManifest(id);
    if (!manifest) {
      throw new Error(`Extension ${id} not found`);
    }
    return manifest;
  });

  fastify.post<{ Params: { id: string } }>('/api/extensions/:id/enable', async (request) => {
    const { id } = request.params;
    await enableExtension(id);
    return { success: true };
  });

  fastify.post<{ Params: { id: string } }>('/api/extensions/:id/disable', async (request) => {
    const { id } = request.params;
    await disableExtension(id);
    return { success: true };
  });

  fastify.post('/api/extensions/reload', async () => {
    discoverExtensions();
    return { extensions: getExtensions() };
  });
}