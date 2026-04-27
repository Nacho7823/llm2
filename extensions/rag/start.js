import { spawn } from 'child_process';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '../../');
const CONFIG_PATH = path.join(PROJECT_ROOT, 'config.json');
const ENV_PATH = path.join(__dirname, '.env');
const SETTINGS_PATH = path.join(__dirname, 'settings.json');

let lightRagProcess = null;

function startLightRAG() {
  if (lightRagProcess) {
    console.log('[LightRAG] Killing existing server process...');
    lightRagProcess.kill();
  }

  console.log('[LightRAG] Starting LightRAG server...');
  
  // Refresh env content from settings before starting
  const currentEnv = dotenvParse(generateEnvContent());

  lightRagProcess = spawn('uv', [
    'run', 
    '--with', 'lightrag-hku[api]', 
    'lightrag-server', 
    '--host', '127.0.0.1', 
    '--port', '9621'
  ], {
    cwd: __dirname,
    stdio: 'inherit',
    env: { ...process.env, ...currentEnv, PYTHONIOENCODING: 'utf-8' }
  });

  lightRagProcess.on('error', (err) => {
    console.error('[LightRAG] Failed to start LightRAG server:', err);
  });

  lightRagProcess.on('exit', (code) => {
    console.log(`[LightRAG] Server exited with code ${code}`);
    if (code !== 0 && code !== null) {
        console.log('[LightRAG] Server crashed, but waiting for manual restart or settings change.');
    }
  });
}

function generateEnvContent() {
  let appConfig = {};
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      appConfig = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
    }
  } catch (err) {}

  const llmConfig = appConfig.llm || {};
  let proxyUrl = 'http://127.0.0.1:3000/api/openai/v1';
  let apiKey = 'sk-placeholder';
  let model = llmConfig.model || 'gpt-4o';
  
  // Embeddings should NOT default to app proxy as it doesn't support them
  let embedProxyUrl = ''; 
  let embedApiKey = 'sk-placeholder';
  let embeddingModel = 'text-embedding-3-large';
  let embeddingDim = '';

  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      const settings = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf-8'));
      
      // LLM Config
      if (settings.llmMode === 'custom') {
        if (settings.baseUrl) proxyUrl = settings.baseUrl;
        if (settings.apiKey) apiKey = settings.apiKey;
      }
      if (settings.llmModel) model = settings.llmModel;

      // Embedding Config (Always Custom)
      if (settings.embeddingBaseUrl) {
        embedProxyUrl = settings.embeddingBaseUrl;
        embedApiKey = settings.apiKey || 'sk-placeholder';
      }
      if (settings.embeddingModel) embeddingModel = settings.embeddingModel;
      embeddingDim = settings.embeddingDimension || '';
    }
  } catch (err) {}

  if (!embedProxyUrl) {
    console.warn('[LightRAG] WARNING: No embedding URL configured. Indexing WILL fail.');
  }

  return `
HOST=127.0.0.1
PORT=9621
CORS_ORIGINS=http://localhost:3000,http://localhost:5173,http://localhost:5174
LLM_BINDING=openai
LLM_BINDING_HOST=${proxyUrl}
LLM_BINDING_API_KEY=${apiKey}
LLM_MODEL=${model}
EMBEDDING_BINDING=openai
EMBEDDING_BINDING_HOST=${embedProxyUrl}
EMBEDDING_BINDING_API_KEY=${embedApiKey}
EMBEDDING_MODEL=${embeddingModel}
EMBEDDING_DIM=${embeddingDim}
EMBEDDING_SEND_DIM=${embeddingDim ? 'True' : 'False'}
WORKING_DIR=${path.join(__dirname, 'rag_storage')}
  `;
}

// Initial start
startLightRAG();

function dotenvParse(content) {
  const lines = content.split('\n');
  const env = {};
  for (const line of lines) {
    const [key, ...val] = line.split('=');
    if (key && val.length > 0) env[key.trim()] = val.join('=').trim();
  }
  return env;
}

// 4. Companion Settings Server (Standalone to avoid touching main app)
const SETTINGS_PORT = 9622;

const settingsServer = http.createServer((req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/settings') {
    const settingsPath = path.join(__dirname, 'settings.json');

    if (req.method === 'GET') {
      try {
        const data = fs.existsSync(settingsPath) ? fs.readFileSync(settingsPath, 'utf-8') : '{}';
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(data);
      } catch (err) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: err.message }));
      }
    } else if (req.method === 'POST') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        try {
          fs.writeFileSync(settingsPath, body, 'utf-8');
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: true }));
        } catch (err) {
          res.writeHead(500);
          res.end(JSON.stringify({ error: err.message }));
        }
      });
    }
  } else if (req.url === '/restart-server' && req.method === 'POST') {
    try {
      startLightRAG();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true }));
    } catch (err) {
      res.writeHead(500);
      res.end(JSON.stringify({ error: err.message }));
    }
  } else {
    res.writeHead(404);
    res.end();
  }
});

settingsServer.listen(SETTINGS_PORT, '127.0.0.1', () => {
  console.log(`[LightRAG] Settings server running on http://127.0.0.1:${SETTINGS_PORT}`);
});
