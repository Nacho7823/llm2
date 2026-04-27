import { describe, it, expect, beforeEach, vi } from 'vitest';

const mockRegister = vi.fn();
const mockGet = vi.fn((path, handler) => ({ method: 'GET', path, handler }));
const mockPost = vi.fn((path, handler) => ({ method: 'POST', path, handler }));
const mockPut = vi.fn((path, handler) => ({ method: 'PUT', path, handler }));
const mockDelete = vi.fn((path, handler) => ({ method: 'DELETE', path, handler }));

const createMockFastify = () => ({
  get: mockGet,
  post: mockPost,
  put: mockPut,
  delete: mockDelete,
  register: mockRegister
});

vi.mock('../config.js', () => ({
  loadConfig: vi.fn(),
  getConfig: vi.fn(() => ({
    llm: { provider: 'openai', model: 'gpt-4o' },
    extensions: { enabled: [], disabled: [] },
    ui: { theme: 'dark', language: 'en' },
    providers: {},
    mcp: { servers: {} }
  })),
  updateConfigApp: vi.fn((updates) => ({ ...updates })),
  getLLMConfig: vi.fn(() => ({ provider: 'openai', model: 'gpt-4o' })),
  getProviderConfig: vi.fn(() => ({ apiKey: 'test' })),
  updateProviderConfig: vi.fn(),
  resetConfig: vi.fn()
}));

vi.mock('../apis/llmApi.js', () => ({
  registerLLMApi: vi.fn()
}));

vi.mock('../apis/extensionsApi.js', () => ({
  registerExtensionsApi: vi.fn()
}));

vi.mock('../apis/mcpApi.js', () => ({
  registerMCPApi: vi.fn()
}));

vi.mock('../services/ChatService.js', () => ({
  chatService: {
    getAll: vi.fn().mockReturnValue([]),
    get: vi.fn(),
    create: vi.fn((title) => ({ id: 'mock-id', title: title || 'New Chat', messages: [], createdAt: Date.now(), updatedAt: Date.now() })),
    delete: vi.fn().mockReturnValue(true),
    update: vi.fn(),
    addMessage: vi.fn()
  }
}));


describe('API Routes Module', () => {
  let mockFastify: ReturnType<typeof createMockFastify>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockFastify = createMockFastify();
  });

  describe('registerApi', () => {
    it('should register all API routes', async () => {
      const { registerApi } = await import('../apis/api.js');

      registerApi(mockFastify as any);

      expect(mockGet).toHaveBeenCalledWith('/api/health', expect.any(Function));
      expect(mockGet).toHaveBeenCalledWith('/api/chats', expect.any(Function));
      expect(mockGet).toHaveBeenCalledWith('/api/config', expect.any(Function));
      expect(mockPost).toHaveBeenCalledWith('/api/chats', expect.any(Function));
      expect(mockPost).toHaveBeenCalledWith('/api/config/reset', expect.any(Function));
      expect(mockPut).toHaveBeenCalledWith('/api/config', expect.any(Function));
      expect(mockPut).toHaveBeenCalledWith('/api/config/key', expect.any(Function));
    });

    it('should register LLM API', async () => {
      const { registerApi } = await import('../apis/api.js');
      const { registerLLMApi } = await import('../apis/llmApi.js');

      registerApi(mockFastify as any);

      expect(registerLLMApi).toHaveBeenCalledWith(mockFastify);
    });

    it('should register extensions API', async () => {
      const { registerApi } = await import('../apis/api.js');
      const { registerExtensionsApi } = await import('../apis/extensionsApi.js');

      registerApi(mockFastify as any);

      expect(registerExtensionsApi).toHaveBeenCalledWith(mockFastify);
    });

    it('should register MCP API', async () => {
      const { registerApi } = await import('../apis/api.js');
      const { registerMCPApi } = await import('../apis/mcpApi.js');

      registerApi(mockFastify as any);

      expect(registerMCPApi).toHaveBeenCalledWith(mockFastify);
    });
  });

  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const { registerApi } = await import('../apis/api.js');

      registerApi(mockFastify as any);

      const healthHandler = mockGet.mock.calls.find((c: any) => c[0] === '/api/health')![1];
      const result = await healthHandler();

      expect(result).toEqual({ status: 'ok' });
    });
  });

  describe('GET /api/config', () => {
    it('should return current config', async () => {
      const { getConfig } = await import('../config.js');
      const { registerApi } = await import('../apis/api.js');

      registerApi(mockFastify as any);

      const configHandler = mockGet.mock.calls.find((c: any) => c[0] === '/api/config')![1];
      const result = await configHandler();

      expect(getConfig).toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  describe('PUT /api/config', () => {
    it('should call updateConfigApp with body', async () => {
      const { updateConfigApp } = await import('../config.js');
      const { registerApi } = await import('../apis/api.js');

      registerApi(mockFastify as any);

      const configHandler = mockPut.mock.calls.find((c: any) => c[0] === '/api/config')![1];
      const mockRequest = { body: { llm: { model: 'gpt-5' } } };
      await configHandler(mockRequest);

      expect(updateConfigApp).toHaveBeenCalledWith({ llm: { model: 'gpt-5' } });
    });
  });

  describe('POST /api/config/reset', () => {
    it('should call resetConfig', async () => {
      const { resetConfig } = await import('../config.js');
      const { registerApi } = await import('../apis/api.js');

      registerApi(mockFastify as any);

      const resetHandler = mockPost.mock.calls.find((c: any) => c[0] === '/api/config/reset')![1];
      await resetHandler();

      expect(resetConfig).toHaveBeenCalled();
    });
  });

  describe('PUT /api/config/key', () => {
    it('should update provider API key', async () => {
      const { getProviderConfig, updateProviderConfig } = await import('../config.js');
      vi.mocked(getProviderConfig).mockReturnValueOnce({});

      const { registerApi } = await import('../apis/api.js');

      registerApi(mockFastify as any);

      const keyHandler = mockPut.mock.calls.find((c: any) => c[0] === '/api/config/key')![1];
      await keyHandler({ body: { provider: 'openai', apiKey: 'new-key' } });

      expect(updateProviderConfig).toHaveBeenCalledWith('openai', { apiKey: 'new-key' });
    });
  });
});

describe('Chats Management', () => {
  let mockFastify: ReturnType<typeof createMockFastify>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockFastify = createMockFastify();
  });

  it('should create new chat with generated id', async () => {
    const { registerApi } = await import('../apis/api.js');

    registerApi(mockFastify as any);

    const { chatService } = await import('../services/ChatService.js');
    const createHandler = mockPost.mock.calls.find((c: any) => c[0] === '/api/chats')![1];
    const result = await createHandler({ body: { title: 'My Chat' } });

    expect(chatService.create).toHaveBeenCalledWith('My Chat');
    expect(result.title).toBe('My Chat');

  });

  it('should use default title when not provided', async () => {
    const { registerApi } = await import('../apis/api.js');

    registerApi(mockFastify as any);

    const createHandler = mockPost.mock.calls.find((c: any) => c[0] === '/api/chats')![1];
    const result = await createHandler({ body: {} });

    expect(result.title).toBe('New Chat');
  });

  it('should delete chat by id', async () => {
    const { registerApi } = await import('../apis/api.js');

    registerApi(mockFastify as any);

    const deleteHandler = mockDelete.mock.calls.find((c: any) => c[0] === '/api/chats/:id')![1];
    const result = await deleteHandler({ params: { id: 'test-id' } });

    expect(result).toEqual({ success: true });
  });
});