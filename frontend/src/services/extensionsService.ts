import type { Extension, ExtensionManifest } from '../../../shared/types';

const API_BASE = '/api';

export const extensionsService = {
  async getExtensions(): Promise<Extension[]> {
    const response = await fetch(`${API_BASE}/extensions`);

    if (!response.ok) {
      throw new Error(`Get extensions error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.extensions || data;
  },

  async getExtension(id: string): Promise<Extension> {
    const response = await fetch(`${API_BASE}/extensions/${id}`);

    if (!response.ok) {
      throw new Error(`Get extension error: ${response.statusText}`);
    }

    return response.json();
  },

  async getManifest(id: string): Promise<ExtensionManifest> {
    const response = await fetch(`${API_BASE}/extensions/${id}/manifest`);

    if (!response.ok) {
      throw new Error(`Get manifest error: ${response.statusText}`);
    }

    return response.json();
  },

  async enable(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/extensions/${id}/enable`, {
      method: 'POST'
    });

    if (!response.ok) {
      throw new Error(`Enable extension error: ${response.statusText}`);
    }
  },

  async disable(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/extensions/${id}/disable`, {
      method: 'POST'
    });

    if (!response.ok) {
      throw new Error(`Disable extension error: ${response.statusText}`);
    }
  },

  async reload(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/extensions/${id}/reload`, {
      method: 'POST'
    });

    if (!response.ok) {
      throw new Error(`Reload extension error: ${response.statusText}`);
    }
  },

  async restart(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/extensions/${id}/restart`, {
      method: 'POST'
    });

    if (!response.ok) {
      throw new Error(`Restart extension error: ${response.statusText}`);
    }
  }
};