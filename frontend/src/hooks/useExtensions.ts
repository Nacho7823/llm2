import { useCallback, useEffect } from 'react';
import { useExtensionsStore } from '../store';
import { extensionsService } from '../services';

export function useExtensions() {
  const store = useExtensionsStore();

  const loadExtensions = useCallback(async () => {
    try {
      store.setLoading(true);
      const extensions = await extensionsService.getExtensions();
      store.setExtensions(extensions);
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Failed to load extensions');
    } finally {
      store.setLoading(false);
    }
  }, []);

  const enableExtension = useCallback(async (id: string) => {
    try {
      await extensionsService.enable(id);
      store.updateExtension(id, { enabled: true });
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Failed to enable extension');
      throw error;
    }
  }, []);

  const disableExtension = useCallback(async (id: string) => {
    try {
      await extensionsService.disable(id);
      store.updateExtension(id, { enabled: false });
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Failed to disable extension');
      throw error;
    }
  }, []);

  const reloadExtension = useCallback(async (id: string) => {
    try {
      store.setLoading(true);
      await extensionsService.reload(id);
      await loadExtensions();
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Failed to reload extension');
      throw error;
    } finally {
      store.setLoading(false);
    }
  }, []);

  const restartExtension = useCallback(async (id: string) => {
    try {
      store.setLoading(true);
      await extensionsService.restart(id);
      await loadExtensions();
    } catch (error) {
      store.setError(error instanceof Error ? error.message : 'Failed to restart extension');
      throw error;
    } finally {
      store.setLoading(false);
    }
  }, []);

  const toggleExtension = useCallback(async (id: string) => {
    const ext = store.extensions.find((e) => e.id === id);
    if (ext?.enabled) {
      await disableExtension(id);
    } else {
      await enableExtension(id);
    }
  }, [store.extensions, enableExtension, disableExtension]);

  useEffect(() => {
    loadExtensions();
  }, []);

  return {
    extensions: store.extensions,
    isLoading: store.isLoading,
    error: store.error,
    loadExtensions,
    enableExtension,
    disableExtension,
    reloadExtension,
    restartExtension,
    toggleExtension
  };
}