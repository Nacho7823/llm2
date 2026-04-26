import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..');
const CONFIG_PATH = join(PROJECT_ROOT, 'config.json');

export interface AppConfig {
  llm: LLMConfig;
  extensions: ExtensionsConfig;
  ui: UIConfig;
  providers: Record<string, ProviderConfig>;
  mcp: MCPConfig;
}

export interface LLMConfig {
  provider: string;
  model: string;
  apiKey?: string;
  baseUrl?: string;
}

export interface ProviderConfig {
  apiKey?: string;
  baseUrl?: string;
}

export interface ExtensionsConfig {
  enabled: string[];
  disabled: string[];
}

export interface UIConfig {
  theme: 'light' | 'dark';
  language: string;
}

export interface MCPServer {
  type: 'remote' | 'local';
  name: string;
  url?: string;
  command?: string[];
  headers?: Record<string, string>;
  enabled: boolean;
}

export interface MCPConfig {
  servers: Record<string, MCPServer>;
}

export const defaultConfig: AppConfig = {
  llm: { provider: 'openai', model: 'gpt-4o', baseUrl: 'https://api.openai.com/v1' },
  extensions: { enabled: [], disabled: [] },
  ui: { theme: 'dark', language: 'en' },
  providers: {},
  mcp: { servers: {} }
};

export let config: AppConfig = { ...defaultConfig };

export function loadConfig(): AppConfig {
  try {
    if (existsSync(CONFIG_PATH)) {
      const data = readFileSync(CONFIG_PATH, 'utf-8');
      config = { ...defaultConfig, ...JSON.parse(data) };
    }
  } catch {
    config = { ...defaultConfig };
  }
  return config;
}

export function saveConfig(): void {
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
}

export function getConfig(): AppConfig {
  return config;
}

export function updateConfigApp(updates: Partial<AppConfig>): AppConfig {
  config = { ...config, ...updates };
  saveConfig();
  return config;
}

export function getLLMConfig(): LLMConfig {
  return config.llm;
}

export function updateLLMConfig(updates: Partial<LLMConfig>): AppConfig {
  config.llm = { ...config.llm, ...updates };
  saveConfig();
  return config;
}

export function getProviderConfig(provider: string): ProviderConfig | undefined {
  return config.providers?.[provider];
}

export function updateProviderConfig(provider: string, updates: Partial<ProviderConfig>): void {
  if (!config.providers) config.providers = {};
  config.providers[provider] = { ...config.providers[provider], ...updates };
  saveConfig();
}

export function resolveApiKey(provider: string, clientApiKey?: string): string {
  if (clientApiKey) return clientApiKey;
  
  const providerConfig = getProviderConfig(provider);
  if (providerConfig?.apiKey) return providerConfig.apiKey;
  
  const envKey = `${provider.toUpperCase()}_API_KEY`;
  const envKeyDefault = `${provider.toUpperCase()}_API_KEY`;
  const envValue = process.env[envKey] || process.env[envKeyDefault];
  if (envValue) return envValue;
  
  return '';
}

export function resolveBaseUrl(provider: string, clientBaseUrl?: string): string {
  if (clientBaseUrl) return clientBaseUrl;
  
  const providerConfig = getProviderConfig(provider);
  if (providerConfig?.baseUrl) return providerConfig.baseUrl;
  
  const envKey = `${provider.toUpperCase()}_BASE_URL`;
  const envValue = process.env[envKey];
  if (envValue) return envValue;
  
  const defaults: Record<string, string> = {
    openai: 'https://api.openai.com/v1',
    anthropic: 'https://api.anthropic.com',
    google: 'https://generativelanguage.googleapis.com/v1',
    ollama: 'http://localhost:11434'
  };
  
  return defaults[provider] || '';
}

export function resetConfig(): AppConfig {
  config = { ...defaultConfig };
  saveConfig();
  return config;
}

export default { 
  loadConfig, 
  saveConfig, 
  getConfig, 
  updateConfigApp, 
  getLLMConfig,
  updateLLMConfig,
  getProviderConfig,
  updateProviderConfig,
  resolveApiKey,
  resolveBaseUrl,
  defaultConfig,
  resetConfig
};