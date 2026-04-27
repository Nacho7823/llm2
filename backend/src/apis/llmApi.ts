import type { FastifyInstance } from 'fastify';
import type { Message } from 'shared/types';
import type { LLMConfig } from '../config.js';
import { chat, streamChat } from '../llms/llm.js';
import { Readable } from 'stream';

export interface ChatRequest {
  chatId?: string; // Optional for backward compatibility, but should be used
  messages: Message[];
  config: LLMConfig;
  stream?: boolean;
}

export function registerLLMApi(fastify: FastifyInstance): void {
  fastify.post<{ Body: ChatRequest }>('/api/llm/chat', async (request, reply) => {
    try {
      const { chatId, messages, config, stream } = request.body;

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
          
          if (chatId) {
            import('./api.js').then(({ chats }) => {
              const chat = chats.get(chatId);
              if (chat) {
                // Ensure messages are up-to-date in the backend state
                chat.messages = messages;
                const assistantMessage: Message = { id: crypto.randomUUID(), role: 'assistant', content: fullText, timestamp: Date.now() };
                chat.messages.push(assistantMessage);
                chat.updatedAt = Date.now();
                chats.set(chatId, chat);
              }
            });
          }
        }).catch((err) => {
          streamObj.push(`data: ${JSON.stringify({ error: err.message })}\n\n`);
          streamObj.push(null);
        });

        return reply.send(streamObj);
      }

      const text = await chat({ messages, config });
      const assistantMessage: Message = { id: crypto.randomUUID(), role: 'assistant' as const, content: text, timestamp: Date.now() };
      
      if (chatId) {
        import('./api.js').then(({ chats }) => {
          const chatData = chats.get(chatId);
          if (chatData) {
            chatData.messages = messages;
            chatData.messages.push(assistantMessage);
            chatData.updatedAt = Date.now();
            chats.set(chatId, chatData);
          }
        });
      }

      return {
        message: assistantMessage
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'LLM request failed';
      reply.status(400);
      return { error: message, message };
    }
  });
}