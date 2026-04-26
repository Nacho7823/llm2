import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('Extensions Core Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getExtensions', () => {
    it('should return array of extensions', async () => {
      const { getExtensions } = await import('../extensions/extensions.js');
      const extensions = getExtensions();
      expect(Array.isArray(extensions)).toBe(true);
    });
  });

  describe('getExtension', () => {
    it('should return undefined for unknown id', async () => {
      const { getExtension } = await import('../extensions/extensions.js');
      const ext = getExtension('unknown');
      expect(ext).toBeUndefined();
    });
  });

  describe('enableExtension', () => {
    it('should throw error for unknown extension', async () => {
      const { enableExtension } = await import('../extensions/extensions.js');
      await expect(enableExtension('unknown')).rejects.toThrow('Extension unknown not found');
    });
  });

  describe('disableExtension', () => {
    it('should throw error for unknown extension', async () => {
      const { disableExtension } = await import('../extensions/extensions.js');
      await expect(disableExtension('unknown')).rejects.toThrow('Extension unknown not found');
    });
  });

  describe('getExtensionManifest', () => {
    it('should return undefined when manifest does not exist', async () => {
      const { getExtensionManifest } = await import('../extensions/extensions.js');
      const manifest = getExtensionManifest('unknown-ext');
      expect(manifest).toBeUndefined();
    });
  });
});