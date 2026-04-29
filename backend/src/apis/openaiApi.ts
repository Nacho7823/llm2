import type { FastifyInstance } from 'fastify';
import { chat, streamChat } from '../services/llm.js';
import { getConfig, resolveApiKey, resolveBaseUrl } from '../config.js';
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
        let fullReasoning = '';
        const accumulatedToolCalls: any[] = [];

        await streamChat({ 
          messages: internalMessages, config, tools, toolChoice: tool_choice, onlyExternalTools
        }, (chunk, type) => {
          if (type === 'reasoning') {
            fullReasoning += chunk;
            reply.raw.write(formatSSEChunk(id, created, targetModel, null, undefined, chunk));
          } else {
            fullText += chunk;
            reply.raw.write(formatSSEChunk(id, created, targetModel, chunk));
          }
          if (reply.raw.flushHeaders) reply.raw.flushHeaders();
        }, (toolEvent) => {
          const tcId = toolEvent.data.toolCallId || toolEvent.data.id;
          const existingIdx = accumulatedToolCalls.findIndex(tc => tc.id === tcId);

          if (toolEvent.type === 'call') {
            if (existingIdx === -1) {
              accumulatedToolCalls.push({
                id: tcId,
                name: toolEvent.data.toolName,
                args: toolEvent.data.args || toolEvent.data.input || {},
                state: 'calling',
                timestamp: Date.now()
              });
            }
          } else if (toolEvent.type === 'result') {
            if (existingIdx !== -1) {
              accumulatedToolCalls[existingIdx].result = toolEvent.data.result || toolEvent.data.output;
              accumulatedToolCalls[existingIdx].state = 'result';
            } else {
              accumulatedToolCalls.push({
                id: tcId,
                name: toolEvent.data.toolName,
                args: toolEvent.data.args || toolEvent.data.input || {},
                result: toolEvent.data.result || toolEvent.data.output,
                state: 'result',
                timestamp: Date.now()
              });
            }
          }

          // Format as OpenAI tool_calls delta to be more standard
          const toolChunk = {
            id,
            object: 'chat.completion.chunk',
            created,
            model: targetModel,
            choices: [{
              index: 0,
              delta: { 
                tool_calls: [{
                  index: 0,
                  id: tcId,
                  type: 'function',
                  function: {
                    name: toolEvent.data.toolName,
                    arguments: JSON.stringify(toolEvent.data.args || toolEvent.data.input || {})
                  },
                  // Custom field to pass the result/type back through the same structure
                  action: toolEvent.type,
                  result: toolEvent.data.result || toolEvent.data.output
                }]
              },
              finish_reason: null
            }]
          };
          reply.raw.write(`data: ${JSON.stringify(toolChunk)}\n\n`);
          if (reply.raw.flushHeaders) reply.raw.flushHeaders();
        });

        // Sync to ChatService if chatId provided
        if (chatId) {
          const userMsg = internalMessages[internalMessages.length - 1];
          // Re-inject think tags if reasoning exists (Backend doesn't need to inject timestamps for simple persistence, 
          // but frontend can handle them if they exist or fallback to order)
          const finalContent = fullReasoning ? `<think>\n${fullReasoning}\n</think>\n\n${fullText}` : fullText;
          
          const assistantMsg = {
            id: crypto.randomUUID(),
            role: 'assistant' as const,
            content: finalContent,
            timestamp: Date.now(),
            toolCalls: accumulatedToolCalls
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

  fastify.get('/api/openai/v1/models', async (req, rep) => {
    const llmConfig = getConfig().llm;
    const baseUrl = resolveBaseUrl(llmConfig.provider, llmConfig.baseUrl);
    const apiKey = resolveApiKey(llmConfig.provider, llmConfig.apiKey);

    try {
      const url = `${baseUrl.replace(/\/$/, '')}/models`;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

      const response = await fetch(url, { headers });

      if (!response.ok) {
        return rep.status(response.status).send({
          error: {
            message: `Failed to fetch models: ${response.statusText}`,
            type: 'server_error'
          }
        });
      }

      const data = await response.json();
      return rep.send(data);
    } catch (error) {
      console.error('[OpenAI Proxy] Fetch Models Error:', error);
      return rep.status(500).send({
        error: {
          message: error instanceof Error ? error.message : 'Failed to fetch models',
          type: 'server_error'
        }
      });
    }
  });
}
