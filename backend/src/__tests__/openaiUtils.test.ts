import { describe, it, expect } from 'vitest';
import { convertToInternalMessages, formatSSEChunk, createChatResponse } from '../utils/openai.js';

describe('OpenAI Utils', () => {
  it('should convert messages to internal format', () => {
    const input = [{ role: 'user', content: 'hello' }];
    const output = convertToInternalMessages(input);
    
    expect(output).toHaveLength(1);
    expect(output[0].role).toBe('user');
    expect(output[0].content).toBe('hello');
    expect(output[0]).toHaveProperty('id');
    expect(output[0]).toHaveProperty('timestamp');
  });

  it('should format SSE chunks correctly', () => {
    const id = '123';
    const created = 1000;
    const model = 'gpt-4';
    const content = 'hi';
    
    const chunk = formatSSEChunk(id, created, model, content);
    
    expect(chunk).toContain('data: {');
    expect(chunk).toContain('"content":"hi"');
    expect(chunk).toContain('"id":"123"');
    expect(chunk).toContain('"finish_reason":null');
  });

  it('should format final SSE stop chunk', () => {
    const chunk = formatSSEChunk('1', 1, 'm', null);
    expect(chunk).toContain('"finish_reason":"stop"');
  });

  it('should create valid chat response', () => {
    const response = createChatResponse('model-a', 'hello world');
    
    expect(response.object).toBe('chat.completion');
    expect(response.choices![0]!.message!.content).toBe('hello world');
    expect(response.model).toBe('model-a');
    expect(response.usage).toBeDefined();
  });
});
