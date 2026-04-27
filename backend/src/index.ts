import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from 'dotenv';
import { loadConfig } from './config.js';
import { registerApi } from './apis/api.js';
import { extensionService } from './services/ExtensionService.js';
import { mcpService } from './services/MCPService.js';

config();

const fastify = Fastify({ logger: true });

await fastify.register(cors, { origin: true });

loadConfig();

// Discovery and auto-start enabled extensions
const discovered = extensionService.discover();
for (const ext of discovered) {
  if (ext.enabled) {
    extensionService.enable(ext.id).catch(err => 
      console.error(`[Extensions] Failed to auto-start ${ext.id}:`, err)
    );
  }
}

registerApi(fastify);

const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
    console.log('Server at http://localhost:3000');
    
    // Trigger tool discovery (auto-connects enabled servers)
    mcpService.getToolsForLLM().catch(err => 
      console.error('[MCP] Failed to auto-start servers:', err)
    );
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();