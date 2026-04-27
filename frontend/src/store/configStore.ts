import { create } from 'zustand';
import type { AppConfig, Theme } from '../../../shared/types';

interface ConfigState {
  config: AppConfig;
  isLoading: boolean;
  error: string | null;

  setConfig: (config: AppConfig) => void;
  updateConfig: (updates: Partial<AppConfig>) => void;

  setLLMConfig: (config: Partial<AppConfig['llm']>) => void;
  setExtensionsConfig: (config: Partial<AppConfig['extensions']>) => void;
  setUIConfig: (config: Partial<AppConfig['ui']>) => void;

  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

const defaultConfig: AppConfig = {
  llm: {
    provider: 'openai',
    model: 'gpt-4o',
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1',
    systemPrompt: 'You are a helpful assistant.',
    temperature: 0.7,
    maxTokens: 2048
  },
  extensions: {
    enabled: [],
    disabled: []
  },
  ui: {
    theme: 'dark' as Theme,
    language: 'en'
  },
  mcp: {
    servers: {}
  },
  openDirectory: ''
};

export const useConfigStore = create<ConfigState>((set) => ({
  config: defaultConfig,
  isLoading: false,
  error: null,

  setConfig: (config) => set({ config }),

  updateConfig: (updates) => set((state) => ({
    config: { ...state.config, ...updates }
  })),

  setLLMConfig: (llm) => set((state) => {
    const newConfig = { ...state.config, llm: { ...state.config.llm, ...llm } };
    fetch('/api/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newConfig)
    }).catch(err => console.error('Failed to persist LLM config:', err));
    return { config: newConfig };
  }),

  setExtensionsConfig: (extensions) => set((state) => ({
    config: { ...state.config, extensions: { ...state.config.extensions, ...extensions } }
  })),

  setUIConfig: (ui) => set((state) => ({
    config: { ...state.config, ui: { ...state.config.ui, ...ui } }
  })),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error })
}));