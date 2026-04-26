import { useCallback, useEffect } from 'react';
import { useConfigStore } from '../store';
import { configService } from '../services';

export function useConfig() {
  const store = useConfigStore();

  const loadConfig = useCallback(async () => {
    try {
      store.setLoading(true);
      const config = await configService.getConfig();
      store.setConfig({
        ...config,
        mcp: config.mcp || { servers: {} }
      });
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Failed to load config');
    } finally {
      store.setLoading(false);
    }
  }, []);

  const updateLLMConfig = useCallback(async (config: Partial<typeof store.config.llm>) => {
    try {
      const newConfig = { llm: { ...store.config.llm, ...config } };
      await configService.updateConfig(newConfig);
      store.setLLMConfig(config);
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Failed to update LLM config');
      throw error;
    }
  }, []);

  const updateUIConfig = useCallback(async (config: Partial<typeof store.config.ui>) => {
    try {
      await configService.updateConfig({ ui: { ...store.config.ui, ...config } });
      store.setUIConfig(config);
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Failed to update UI config');
      throw error;
    }
  }, []);

  const updateExtensionsConfig = useCallback(async (config: Partial<typeof store.config.extensions>) => {
    try {
      await configService.updateConfig({ extensions: { ...store.config.extensions, ...config } });
      store.setExtensionsConfig(config);
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Failed to update extensions config');
      throw error;
    }
  }, []);

  const resetConfig = useCallback(async () => {
    try {
      const config = await configService.resetConfig();
      store.setConfig(config);
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Failed to reset config');
      throw error;
    }
  }, []);

  const setTheme = useCallback(async (theme: 'light' | 'dark') => {
    await updateUIConfig({ theme });
  }, [updateUIConfig]);

  useEffect(() => {
    loadConfig();
  }, []);

  return {
    config: store.config,
    isLoading: store.isLoading,
    error: store.error,
    loadConfig,
    updateLLMConfig,
    updateUIConfig,
    updateExtensionsConfig,
    resetConfig,
    setTheme
  };
}