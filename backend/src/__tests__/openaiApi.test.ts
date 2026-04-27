import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../llms/llm.js', () => ({
  chat: vi.fn(),
  streamChat: vi.fn()
}));

vi.mock('../config.js', () => ({
  getConfig: vi.fn().mockReturnValue({ llm: { provider: 'openai', model: 'gpt-4o' } })
}));

const mockRegister = vi.fn();
const mockGet = vi.fn((path, handler) => ({ method: 'GET', path, handler }));
const mockPost = vi.fn((path, handler) => ({ method: 'POST', path, handler }));

describe('OpenAI API Proxy Module', () => {
  let mockFastify: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockFastify = {
      get: mockGet,
      post: mockPost,
      register: mockRegister
    };
  });

  describe('registerOpenAIApi', () => {
    it('should register openai chat completion route', async () => {
      const { registerOpenAIApi } = await import('../apis/openaiApi.js');

      registerOpenAIApi(mockFastify);

      expect(mockPost).toHaveBeenCalledWith('/api/openai/v1/chat/completions', expect.any(Function));
    });

    it('should handle non-streaming chat completions', async () => {
      const { registerOpenAIApi } = await import('../apis/openaiApi.js');
      const { chat } = await import('../llms/llm.js');

      vi.mocked(chat).mockResolvedValue('Hello there!');

      registerOpenAIApi(mockFastify);

      const handler = mockPost.mock.calls.find((c: any) => c[0] === '/api/openai/v1/chat/completions')[1];
      
      const reply = {
        header: vi.fn(),
        send: vi.fn(),
        status: vi.fn()
      };

      const request = {
        body: {
          model: 'gpt-3.5-turbo',
          messages: [{ role: 'user', content: 'Hi' }]
        }
      };

      const result = await handler(request, reply);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('object', 'chat.completion');
      expect(result).toHaveProperty('model', 'gpt-3.5-turbo');
      expect(result.choices[0].message).toEqual({ role: 'assistant', content: 'Hello there!' });
    });
  });
});
