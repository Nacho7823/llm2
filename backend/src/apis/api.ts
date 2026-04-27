import type { FastifyInstance } from 'fastify';
import type { Message, Chat, AppConfig } from '../../../shared/types/index.js';
import { loadConfig, getConfig, updateConfigApp, getLLMConfig, getProviderConfig, updateProviderConfig, resetConfig } from '../config.js';
// import { registerLLMApi } from './llmApi.js';
import { registerExtensionsApi } from './extensionsApi.js';
import { registerMCPApi } from './mcpApi.js';
import { registerOpenAIApi } from './openaiApi.js';
import { registerWorkspaceApi } from './workspaceApi.js';

export const chats = new Map<string, Chat>();

function registerApi(fastify: FastifyInstance): void {
  // registerLLMApi(fastify); // Deprecated in favor of OpenAI proxy
  registerExtensionsApi(fastify);
  registerMCPApi(fastify);
  registerOpenAIApi(fastify);
  registerWorkspaceApi(fastify);

  fastify.get('/api/health', async () => ({ status: 'ok' }));

  fastify.get('/api/chats', async () => Array.from(chats.values()));

  fastify.get<{ Params: { id: string } }>('/api/chats/:id', async (request) => {
    const { id } = request.params;
    return chats.get(id);
  });

  fastify.post<{ Body: { title?: string } }>('/api/chats', async (request) => {
    const id = crypto.randomUUID();
    const chat: Chat = {
      id,
      title: request.body?.title || 'New Chat',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    chats.set(id, chat);
    return chat;
  });

  fastify.delete<{ Params: { id: string } }>('/api/chats/:id', async (request) => {
    const { id } = request.params;
    chats.delete(id);
    return { success: true };
  });

  fastify.get('/api/config', async () => getConfig());

  fastify.put<{ Body: Partial<AppConfig> }>('/api/config', async (request) => {
    return updateConfigApp(request.body as Partial<AppConfig>);
  });

  fastify.put<{ Body: { provider: string; apiKey: string } }>('/api/config/key', async (request) => {
    const { provider, apiKey } = request.body;
    const providerConfig = getProviderConfig(provider) || {};
    updateProviderConfig(provider, { ...providerConfig, apiKey });
    return getConfig();
  });

  fastify.post('/api/config/reset', async () => {
    return resetConfig();
  });
}

export { registerApi };
export default { registerApi };