import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from 'dotenv';
import { loadConfig } from './config.js';
import { registerApi } from './apis/api.js';
import { discoverExtensions } from './extensions/extensions.js';
import { getMCPToolsForLLM } from './apis/mcpApi.js';

config();

const fastify = Fastify({ logger: true });

await fastify.register(cors, { origin: true });

loadConfig();
discoverExtensions();

registerApi(fastify);

const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
    console.log('Server at http://localhost:3000');
    
    // Auto-start enabled MCP servers
    getMCPToolsForLLM().catch(err => console.error('[MCP] Failed to auto-start servers:', err));
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();