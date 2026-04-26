import { create } from 'zustand';
import type { Extension, ExtensionManifest } from '../../../shared/types';

interface ExtensionsState {
  extensions: Extension[];
  extensionManifests: Map<string, ExtensionManifest>;
  isLoading: boolean;
  error: string | null;

  setExtensions: (extensions: Extension[]) => void;
  addExtension: (extension: Extension) => void;
  updateExtension: (id: string, updates: Partial<Extension>) => void;
  removeExtension: (id: string) => void;

  setManifests: (manifests: Map<string, ExtensionManifest>) => void;
  getManifest: (id: string) => ExtensionManifest | undefined;

  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useExtensionsStore = create<ExtensionsState>((set, get) => ({
  extensions: [],
  extensionManifests: new Map(),
  isLoading: false,
  error: null,

  setExtensions: (extensions) => set({ extensions }),

  addExtension: (extension) => set((state) => ({
    extensions: [...state.extensions, extension]
  })),

  updateExtension: (id, updates) => set((state) => ({
    extensions: state.extensions.map((e) =>
      e.id === id ? { ...e, ...updates } : e
    )
  })),

  removeExtension: (id) => set((state) => ({
    extensions: state.extensions.filter((e) => e.id !== id)
  })),

  setManifests: (extensionManifests) => set({ extensionManifests }),

  getManifest: (id) => get().extensionManifests.get(id),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error })
}));