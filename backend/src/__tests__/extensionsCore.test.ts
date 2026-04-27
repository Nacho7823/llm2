import { describe, it, expect, beforeEach, vi } from 'vitest';
import { extensionService } from '../services/ExtensionService.js';

describe('Extensions Core Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAll', () => {
    it('should return array of extensions', async () => {
      const extensions = extensionService.getAll();
      expect(Array.isArray(extensions)).toBe(true);
    });
  });

  describe('getById', () => {
    it('should return undefined for unknown id', async () => {
      const ext = extensionService.getById('unknown');
      expect(ext).toBeUndefined();
    });
  });

  describe('enable', () => {
    it('should throw error for unknown extension', async () => {
      await expect(extensionService.enable('unknown')).rejects.toThrow('Extension unknown not found');
    });
  });

  describe('disable', () => {
    it('should throw error for unknown extension', async () => {
      await expect(extensionService.disable('unknown')).rejects.toThrow('Extension unknown not found');
    });
  });

  describe('getManifest', () => {
    it('should return undefined when extension does not exist', async () => {
      const manifest = extensionService.getManifest('unknown-ext');
      expect(manifest).toBeUndefined();
    });
  });
});