import type { FastifyInstance } from 'fastify';
import type { Message } from 'shared/types';
import type { LLMConfig } from '../config.js';
import { chat, streamChat } from '../llms/llm.js';
import { Readable } from 'stream';

export interface ChatRequest {
  messages: Message[];
  config: LLMConfig;
  stream?: boolean;
}

export function registerLLMApi(fastify: FastifyInstance): void {
  fastify.post<{ Body: ChatRequest }>('/api/llm/chat', async (request, reply) => {
    try {
      const { messages, config, stream } = request.body;

      if (stream) {
        reply.header('Content-Type', 'text/event-stream');
        reply.header('Cache-Control', 'no-cache');
        reply.header('Connection', 'keep-alive');

        const streamObj = new Readable({
          read() {}
        });

        streamObj.push(`data: ${JSON.stringify({ choices: [{ delta: { content: '' } }] })}\n\n`);

        streamChat({ messages, config }, (chunk) => {
          streamObj.push(`data: ${JSON.stringify({ choices: [{ delta: { content: chunk } }] })}\n\n`);
        }).then((fullText) => {
          streamObj.push('data: [DONE]\n\n');
          streamObj.push(null);
        }).catch((err) => {
          streamObj.push(`data: ${JSON.stringify({ error: err.message })}\n\n`);
          streamObj.push(null);
        });

        return reply.send(streamObj);
      }

      const text = await chat({ messages, config });
      return {
        message: { id: crypto.randomUUID(), role: 'assistant' as const, content: text, timestamp: Date.now() }
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'LLM request failed';
      reply.status(400);
      return { error: message, message };
    }
  });
}