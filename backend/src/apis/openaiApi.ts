import type { FastifyInstance } from 'fastify';
import { chat, streamChat } from '../services/llm.js';
import { getConfig } from '../config.js';
import { 
  convertToInternalMessages, 
  formatSSEChunk, 
  createChatResponse 
} from '../utils/openai.js';

export function registerOpenAIApi(fastify: FastifyInstance): void {
  
  const handleChatRequest = async (request: any, reply: any, onlyExternalTools: boolean = false) => {
    try {
      const { model, messages, stream, tools, tool_choice, temperature, max_tokens } = request.body;
      const config = { ...getConfig().llm };
      
      // Override config with request parameters if provided
      if (temperature !== undefined) config.temperature = temperature;
      if (max_tokens !== undefined) config.maxTokens = max_tokens;
      
      const targetModel = model || config.model;

      const internalMessages = convertToInternalMessages(messages);
      const chatId = request.headers['x-chat-id'] as string | undefined;

      console.log('[OpenAI Proxy] Config being used:', {
        systemPrompt: config.systemPrompt,
        model: targetModel,
        temperature: config.temperature
      });

      // --- Streaming Response ---
      if (stream) {
        reply.raw.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
          'Access-Control-Allow-Origin': '*'
        });

        const id = `chatcmpl-${crypto.randomUUID()}`;
        const created = Math.floor(Date.now() / 1000);

        // Initial Role Chunk
        reply.raw.write(formatSSEChunk(id, created, targetModel, null, 'assistant'));

        let fullText = '';
        await streamChat({ 
          messages: internalMessages, config, tools, toolChoice: tool_choice, onlyExternalTools
        }, (chunk) => {
          fullText += chunk;
          reply.raw.write(formatSSEChunk(id, created, targetModel, chunk));
          if (reply.raw.flushHeaders) reply.raw.flushHeaders();
        });

        // Sync to ChatService if chatId provided
        if (chatId) {
          const userMsg = internalMessages[internalMessages.length - 1];
          const assistantMsg = {
            id: crypto.randomUUID(),
            role: 'assistant' as const,
            content: fullText,
            timestamp: Date.now()
          };
          
          import('../services/ChatService.js').then(({ chatService }) => {
            chatService.addMessage(chatId, userMsg);
            chatService.addMessage(chatId, assistantMsg);
          });
        }

        reply.raw.write('data: [DONE]\n\n');
        reply.raw.end();
        return reply;
      }

      // --- Normal Response ---
      const text = await chat({ 
        messages: internalMessages, config, tools, toolChoice: tool_choice, onlyExternalTools
      });

      // Sync to ChatService if chatId provided
      if (chatId) {
        const userMsg = internalMessages[internalMessages.length - 1];
        const assistantMsg = {
          id: crypto.randomUUID(),
          role: 'assistant' as const,
          content: text,
          timestamp: Date.now()
        };
        
        import('../services/ChatService.js').then(({ chatService }) => {
          chatService.addMessage(chatId, userMsg);
          chatService.addMessage(chatId, assistantMsg);
        });
      }

      return createChatResponse(targetModel, text);

    } catch (error) {
      console.error('[OpenAI Proxy] Request Error:', error);
      reply.status(500).send({ 
        error: { 
          message: error instanceof Error ? error.message : 'Internal Server Error',
          type: 'server_error'
        } 
      });
    }

  };

  fastify.post('/api/openai/v1/chat/completions', (req, rep) => handleChatRequest(req, rep, false));
  fastify.post('/api/openai/tools/v1/chat/completions', (req, rep) => handleChatRequest(req, rep, false));
  fastify.post('/api/openai/external/v1/chat/completions', (req, rep) => handleChatRequest(req, rep, true));
}


