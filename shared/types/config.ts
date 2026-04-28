import type { MCPConfig } from './mcp.js';

export type Theme = 'light' | 'dark';

export interface ProviderConfig {
  apiKey?: string;
  baseUrl?: string;
}

export interface AppConfig {
  llm: LLMConfig;
  extensions: ExtensionsConfig;
  ui: UIConfig;
  providers: Record<string, ProviderConfig>;
  mcp: MCPConfig;
  openDirectory?: string;
}

export interface LLMConfig {
  provider: string;
  model: string;
  apiKey?: string;
  baseUrl?: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface ExtensionsConfig {
  enabled: string[];
  disabled: string[];
}

export interface UIConfig {
  theme: Theme;
  language: string;
}

export interface ConfigUpdate {
  key: string;
  value: unknown;
}