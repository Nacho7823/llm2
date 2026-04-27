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
const discovered = discoverExtensions();

// Auto-start enabled extensions
for (const ext of discovered) {
  if (ext.enabled) {
    import('./extensions/extensions.js').then(m => m.startExtension(ext.id)).catch(err => console.error(`[Extensions] Failed to start ${ext.id}:`, err));
  }
}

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