import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  loadConfig,
  getConfig,
  updateConfigApp,
  getLLMConfig,
  updateLLMConfig,
  getProviderConfig,
  updateProviderConfig,
  resolveApiKey,
  resolveBaseUrl,
  resetConfig,
  defaultConfig
} from '../config.js';

vi.mock('fs', async () => {
  const actual = await vi.importActual('fs');
  return {
    ...actual,
    readFileSync: vi.fn(),
    writeFileSync: vi.fn(),
    existsSync: vi.fn().mockReturnValue(false)
  };
});

describe('Config Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('loadConfig', () => {
    it('should return config (basic test)', () => {
      const config = loadConfig();
      expect(config.llm).toBeDefined();
    });
  });

  describe('getConfig', () => {
    it('should return current config', () => {
      const config = getConfig();
      expect(config).toBeDefined();
      expect(config.llm).toBeDefined();
    });

    it('should return same instance on multiple calls', () => {
      const config1 = getConfig();
      const config2 = getConfig();
      expect(config1).toBe(config2);
    });
  });

  describe('getLLMConfig', () => {
    it('should return LLM portion of config', () => {
      const llmConfig = getLLMConfig();
      expect(llmConfig).toHaveProperty('provider');
      expect(llmConfig).toHaveProperty('model');
    });
  });

  describe('getProviderConfig', () => {
    it('should return undefined for unknown provider', () => {
      const providerConfig = getProviderConfig('unknown');
      expect(providerConfig).toBeUndefined();
    });

    it('should return provider config when set', () => {
      updateProviderConfig('openai', { apiKey: 'test-key' });
      const providerConfig = getProviderConfig('openai');
      expect(providerConfig?.apiKey).toBe('test-key');
    });
  });

  describe('updateProviderConfig', () => {
    it('should create provider entry if not exists', () => {
      updateProviderConfig('newprovider', { apiKey: 'key', baseUrl: 'http://test' });
      const config = getProviderConfig('newprovider');
      expect(config?.apiKey).toBe('key');
    });
  });

  describe('resolveApiKey', () => {
    it('should prioritize client api key', () => {
      const key = resolveApiKey('openai', 'client-key');
      expect(key).toBe('client-key');
    });

    it('should return empty string as last resort', () => {
      const key = resolveApiKey('unknownprovider');
      expect(key).toBe('');
    });
  });

  describe('resolveBaseUrl', () => {
    it('should prioritize client base url', () => {
      const url = resolveBaseUrl('ollama', 'http://localhost:11434');
      expect(url).toBe('http://localhost:11434');
    });

    it('should return empty string for unknown provider with no config', () => {
      const url = resolveBaseUrl('unknown');
      expect(url).toBe('');
    });
  });

  describe('updateConfigApp', () => {
    it('should update multiple config sections', () => {
      const result = updateConfigApp({
        ui: { theme: 'light', language: 'es' }
      });
      expect(result.ui.theme).toBe('light');
      expect(result.ui.language).toBe('es');
    });
  });
});

describe('Config Defaults', () => {
  it('should have valid default LLM config', () => {
    expect(defaultConfig.llm.provider).toBe('openai');
    expect(defaultConfig.llm.model).toBe('gpt-4o');
  });

  it('should have valid default extensions config', () => {
    expect(defaultConfig.extensions).toHaveProperty('enabled');
    expect(defaultConfig.extensions).toHaveProperty('disabled');
  });

  it('should have valid default UI config', () => {
    expect(defaultConfig.ui.theme).toBe('dark');
    expect(defaultConfig.ui.language).toBe('en');
  });

  it('should have valid default MCP config', () => {
    expect(defaultConfig.mcp).toHaveProperty('servers');
  });
});