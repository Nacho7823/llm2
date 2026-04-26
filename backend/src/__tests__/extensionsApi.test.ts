import { describe, it, expect, beforeEach, vi } from 'vitest';

const mockRegister = vi.fn();
const mockGet = vi.fn((path, handler) => ({ method: 'GET', path, handler }));
const mockPost = vi.fn((path, handler) => ({ method: 'POST', path, handler }));

vi.mock('../extensions/extensions.js', () => ({
  discoverExtensions: vi.fn(),
  getExtensions: vi.fn().mockReturnValue([]),
  enableExtension: vi.fn().mockResolvedValue(undefined),
  disableExtension: vi.fn().mockResolvedValue(undefined),
  getExtensionManifest: vi.fn()
}));

describe('Extensions API Module', () => {
  let mockFastify: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockFastify = {
      get: mockGet,
      post: mockPost,
      register: mockRegister
    };
  });

  describe('registerExtensionsApi', () => {
    it('should register all extension routes', async () => {
      const { registerExtensionsApi } = await import('../apis/extensionsApi.js');

      registerExtensionsApi(mockFastify);

      expect(mockGet).toHaveBeenCalledWith('/api/extensions', expect.any(Function));
      expect(mockGet).toHaveBeenCalledWith('/api/extensions/:id', expect.any(Function));
      expect(mockGet).toHaveBeenCalledWith('/api/extensions/:id/manifest', expect.any(Function));
      expect(mockPost).toHaveBeenCalledWith('/api/extensions/:id/enable', expect.any(Function));
      expect(mockPost).toHaveBeenCalledWith('/api/extensions/:id/disable', expect.any(Function));
      expect(mockPost).toHaveBeenCalledWith('/api/extensions/reload', expect.any(Function));
    });
  });

  describe('GET /api/extensions', () => {
    it('should return all extensions', async () => {
      const { getExtensions } = await import('../extensions/extensions.js');
      const { registerExtensionsApi } = await import('../apis/extensionsApi.js');

      vi.mocked(getExtensions).mockReturnValueOnce([
        { id: 'ext1', name: 'Ext 1', description: 'Test', version: '1.0', enabled: true, state: 'enable' as const },
        { id: 'ext2', name: 'Ext 2', description: 'Test 2', version: '1.0', enabled: false, state: 'disable' as const }
      ]);

      registerExtensionsApi(mockFastify);

      const listHandler = mockGet.mock.calls.find((c: any) => c[0] === '/api/extensions')[1];
      const result = await listHandler();

      expect(result).toHaveProperty('extensions');
      expect(result.extensions).toHaveLength(2);
    });
  });

  describe('GET /api/extensions/:id', () => {
    it('should return extension by id', async () => {
      const { getExtensions } = await import('../extensions/extensions.js');
      const { registerExtensionsApi } = await import('../apis/extensionsApi.js');

      vi.mocked(getExtensions).mockReturnValueOnce([
        { id: 'test-ext', name: 'Test', description: 'Test', version: '1.0', enabled: true, state: 'enable' as const }
      ]);

      registerExtensionsApi(mockFastify);

      const handler = mockGet.mock.calls.find((c: any) => c[0] === '/api/extensions/:id')[1];
      const result = await handler({ params: { id: 'test-ext' } });

      expect(result).toHaveProperty('id', 'test-ext');
    });

    it('should throw error for unknown extension', async () => {
      const { getExtensions } = await import('../extensions/extensions.js');
      const { registerExtensionsApi } = await import('../apis/extensionsApi.js');

      vi.mocked(getExtensions).mockReturnValueOnce([]);

      registerExtensionsApi(mockFastify);

      const handler = mockGet.mock.calls.find((c: any) => c[0] === '/api/extensions/:id')[1];

      await expect(handler({ params: { id: 'unknown' } })).rejects.toThrow('Extension unknown not found');
    });
  });

  describe('GET /api/extensions/:id/manifest', () => {
    it('should return extension manifest', async () => {
      const { getExtensionManifest } = await import('../extensions/extensions.js');
      const { registerExtensionsApi } = await import('../apis/extensionsApi.js');

      vi.mocked(getExtensionManifest).mockReturnValueOnce({
        id: 'test-ext',
        name: 'Test Extension',
        version: '1.0.0',
        description: 'A test extension'
      });

      registerExtensionsApi(mockFastify);

      const handler = mockGet.mock.calls.find((c: any) => c[0] === '/api/extensions/:id/manifest')[1];
      const result = await handler({ params: { id: 'test-ext' } });

      expect(result.id).toBe('test-ext');
      expect(result.version).toBe('1.0.0');
    });

    it('should throw error for unknown extension', async () => {
      const { getExtensionManifest } = await import('../extensions/extensions.js');
      const { registerExtensionsApi } = await import('../apis/extensionsApi.js');

      vi.mocked(getExtensionManifest).mockReturnValueOnce(undefined);

      registerExtensionsApi(mockFastify);

      const handler = mockGet.mock.calls.find((c: any) => c[0] === '/api/extensions/:id/manifest')[1];

      await expect(handler({ params: { id: 'unknown' } })).rejects.toThrow('Extension unknown not found');
    });
  });

  describe('POST /api/extensions/:id/enable', () => {
    it('should enable extension', async () => {
      const { enableExtension } = await import('../extensions/extensions.js');
      const { registerExtensionsApi } = await import('../apis/extensionsApi.js');

      registerExtensionsApi(mockFastify);

      const handler = mockPost.mock.calls.find((c: any) => c[0] === '/api/extensions/:id/enable')[1];
      const result = await handler({ params: { id: 'test-ext' } });

      expect(enableExtension).toHaveBeenCalledWith('test-ext');
      expect(result).toEqual({ success: true });
    });
  });

  describe('POST /api/extensions/:id/disable', () => {
    it('should disable extension', async () => {
      const { disableExtension } = await import('../extensions/extensions.js');
      const { registerExtensionsApi } = await import('../apis/extensionsApi.js');

      registerExtensionsApi(mockFastify);

      const handler = mockPost.mock.calls.find((c: any) => c[0] === '/api/extensions/:id/disable')[1];
      const result = await handler({ params: { id: 'test-ext' } });

      expect(disableExtension).toHaveBeenCalledWith('test-ext');
      expect(result).toEqual({ success: true });
    });
  });

  describe('POST /api/extensions/reload', () => {
    it('should discover and return extensions', async () => {
      const { discoverExtensions, getExtensions } = await import('../extensions/extensions.js');
      const { registerExtensionsApi } = await import('../apis/extensionsApi.js');

      vi.mocked(discoverExtensions).mockReturnValueOnce([]);
      vi.mocked(getExtensions).mockReturnValueOnce([]);

      registerExtensionsApi(mockFastify);

      const handler = mockPost.mock.calls.find((c: any) => c[0] === '/api/extensions/reload')[1];
      const result = await handler();

      expect(discoverExtensions).toHaveBeenCalled();
      expect(result).toHaveProperty('extensions');
    });
  });
});