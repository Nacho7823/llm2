import type { FastifyInstance } from 'fastify';
import type { Message, Chat, AppConfig } from '../../../shared/types/index.js';
import { loadConfig, getConfig, updateConfigApp, getLLMConfig, getProviderConfig, updateProviderConfig, resetConfig } from '../config.js';
import { agentService } from '../services/AgentService.js';
import type { CustomAgent } from '../../../shared/types/agent.js';
// import { registerLLMApi } from './llmApi.js';
import { registerExtensionsApi } from './extensionsApi.js';
import { registerMCPApi } from './mcpApi.js';
import { registerOpenAIApi } from './openaiApi.js';
import { registerWorkspaceApi } from './workspaceApi.js';

import { chatService } from '../services/ChatService.js';

function registerApi(fastify: FastifyInstance): void {
  // registerLLMApi(fastify); // Deprecated in favor of OpenAI proxy
  registerExtensionsApi(fastify);
  registerMCPApi(fastify);
  registerOpenAIApi(fastify);
  registerWorkspaceApi(fastify);

  fastify.get('/api/health', async () => ({ status: 'ok' }));

  fastify.get('/api/chats', async () => chatService.getAll());

  fastify.get<{ Params: { id: string } }>('/api/chats/:id', async (request, reply) => {
    const { id } = request.params;
    const chat = chatService.get(id);
    if (!chat) return reply.status(404).send({ error: 'Chat not found' });
    return chat;
  });

  fastify.post<{ Body: { title?: string } }>('/api/chats', async (request) => {
    return chatService.create(request.body?.title);
  });

  fastify.delete<{ Params: { id: string } }>('/api/chats/:id', async (request) => {
    const { id } = request.params;
    return { success: chatService.delete(id) };
  });

  fastify.patch<{ Params: { id: string }, Body: Partial<Chat> }>('/api/chats/:id', async (request, reply) => {
    const { id } = request.params;
    const chat = chatService.update(id, request.body);
    if (!chat) return reply.status(404).send({ error: 'Chat not found' });
    return chat;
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

  fastify.get('/api/agents', async () => agentService.getAll());
  
  fastify.post<{ Body: { name: string; systemPrompt: string } }>('/api/agents', async (request) => {
    return agentService.create(request.body);
  });

  fastify.patch<{ Params: { id: string }, Body: Partial<CustomAgent> }>('/api/agents/:id', async (request, reply) => {
    const { id } = request.params;
    const agent = agentService.update(id, request.body);
    if (!agent) return reply.status(404).send({ error: 'Agent not found' });
    return agent;
  });

  fastify.delete<{ Params: { id: string } }>('/api/agents/:id', async (request) => {
    const { id } = request.params;
    return { success: agentService.delete(id) };
  });
}

export { registerApi };
export default { registerApi };