import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../services/llm.js', () => ({
  chat: vi.fn(),
  streamChat: vi.fn()
}));

vi.mock('../config.js', () => ({
  getConfig: vi.fn().mockReturnValue({ llm: { provider: 'openai', model: 'gpt-4o' } })
}));

const mockPost = vi.fn();

describe('OpenAI API Proxy Module', () => {
  let mockFastify: any;

  beforeEach(() => {
    vi.clearAllMocks();
    mockFastify = {
      post: mockPost
    };
  });

  it('should register all three OpenAI endpoints', async () => {
    const { registerOpenAIApi } = await import('../apis/openaiApi.js');
    registerOpenAIApi(mockFastify);

    expect(mockPost).toHaveBeenCalledWith('/api/openai/v1/chat/completions', expect.any(Function));
    expect(mockPost).toHaveBeenCalledWith('/api/openai/tools/v1/chat/completions', expect.any(Function));
    expect(mockPost).toHaveBeenCalledWith('/api/openai/external/v1/chat/completions', expect.any(Function));
  });

  it('should pass onlyExternalTools=true to handler for external endpoint', async () => {
    const { registerOpenAIApi } = await import('../apis/openaiApi.js');
    const { chat } = await import('../services/llm.js');
    registerOpenAIApi(mockFastify);

    // Get the handler for the external endpoint
    const externalCall = mockPost.mock.calls.find(c => c[0] === '/api/openai/external/v1/chat/completions')!;
    const handler = externalCall[1];

    const reply = { status: vi.fn().mockReturnThis(), send: vi.fn() };
    const request = { body: { messages: [{ role: 'user', content: 'Hi' }] } };

    await handler(request, reply);

    // Check that chat was called with onlyExternalTools: true
    expect(chat).toHaveBeenCalledWith(expect.objectContaining({
      onlyExternalTools: true
    }));
  });

  it('should handle non-streaming response correctly', async () => {
    const { registerOpenAIApi } = await import('../apis/openaiApi.js');
    const { chat } = await import('../services/llm.js');
    vi.mocked(chat).mockResolvedValue('Mock Response');

    registerOpenAIApi(mockFastify);
    const handler = mockPost.mock.calls[0][1];

    const result = await handler({ body: { messages: [], model: 'test-model' } }, {});

    expect(result.object).toBe('chat.completion');
    expect(result.choices[0].message.content).toBe('Mock Response');
    expect(result.model).toBe('test-model');
  });
});
