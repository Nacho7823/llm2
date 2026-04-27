import type { FastifyInstance } from 'fastify';
import type { Message } from 'shared/types';
import { chat, streamChat } from '../llms/llm.js';
import { getConfig } from '../config.js';
import { Readable } from 'stream';

interface OpenAIChatRequest {
  model: string;
  messages: Array<{ role: string; content: string }>;
  stream?: boolean;
}

export function registerOpenAIApi(fastify: FastifyInstance): void {
  fastify.post<{ Body: OpenAIChatRequest }>('/api/openai/v1/chat/completions', async (request, reply) => {
    try {
      const { model, messages, stream } = request.body;

      // Convert OpenAI messages to internal Message format
      const internalMessages: Message[] = messages.map(m => ({
        id: crypto.randomUUID(),
        role: m.role as 'system' | 'user' | 'assistant',
        content: m.content,
        timestamp: Date.now()
      }));

      // Use the current system LLM config instead of the requested model, 
      // or optionally override the model if needed. Here we use the system default.
      const config = getConfig().llm;
      const created = Math.floor(Date.now() / 1000);
      const id = `chatcmpl-${crypto.randomUUID()}`;

      if (stream) {
        reply.header('Content-Type', 'text/event-stream');
        reply.header('Cache-Control', 'no-cache');
        reply.header('Connection', 'keep-alive');

        const streamObj = new Readable({
          read() {}
        });

        streamObj.push(`data: ${JSON.stringify({
          id,
          object: 'chat.completion.chunk',
          created,
          model: model || config.model,
          choices: [{ index: 0, delta: { role: 'assistant', content: '' }, finish_reason: null }]
        })}\n\n`);

        streamChat({ messages: internalMessages, config }, (chunk) => {
          streamObj.push(`data: ${JSON.stringify({
            id,
            object: 'chat.completion.chunk',
            created,
            model: model || config.model,
            choices: [{ index: 0, delta: { content: chunk }, finish_reason: null }]
          })}\n\n`);
        }).then(() => {
          streamObj.push(`data: ${JSON.stringify({
            id,
            object: 'chat.completion.chunk',
            created,
            model: model || config.model,
            choices: [{ index: 0, delta: {}, finish_reason: 'stop' }]
          })}\n\n`);
          streamObj.push('data: [DONE]\n\n');
          streamObj.push(null);
        }).catch((err) => {
          streamObj.push(`data: ${JSON.stringify({ error: err.message })}\n\n`);
          streamObj.push(null);
        });

        return reply.send(streamObj);
      }

      // Non-streaming
      const text = await chat({ messages: internalMessages, config });

      return {
        id,
        object: 'chat.completion',
        created,
        model: model || config.model,
        choices: [{
          index: 0,
          message: {
            role: 'assistant',
            content: text
          },
          finish_reason: 'stop'
        }],
        usage: {
          prompt_tokens: 0,
          completion_tokens: 0,
          total_tokens: 0
        }
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'OpenAI proxy request failed';
      reply.status(400);
      return {
        error: {
          message,
          type: 'invalid_request_error',
          param: null,
          code: null
        }
      };
    }
  });
}
