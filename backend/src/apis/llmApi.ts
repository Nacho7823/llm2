import { chatService } from '../services/ChatService.js';

export function registerLLMApi(fastify: FastifyInstance): void {
  fastify.post<{ Body: LLMRequest }>('/api/llm/chat', async (request, reply) => {
    try {
      const { chatId, messages, config, stream } = request.body;

      if (stream) {
        reply.header('Content-Type', 'text/event-stream');
        reply.header('Cache-Control', 'no-cache');
        reply.header('Connection', 'keep-alive');

        const streamObj = new Readable({
          read() {}
        });

        // Initial empty chunk for immediate UI feedback
        streamObj.push(`data: ${JSON.stringify({ choices: [{ delta: { content: '' } }] })}\n\n`);

        llmStreamChat({ messages, config }, (chunk) => {
          streamObj.push(`data: ${JSON.stringify({ choices: [{ delta: { content: chunk } }] })}\n\n`);
        }).then((fullText) => {
          const assistantMessage = createAssistantMessage(fullText);
          streamObj.push('data: [DONE]\n\n');
          streamObj.push(null);
          
          if (chatId) {
            updateChatHistory(chatId, messages, assistantMessage);
          }
        }).catch((err) => {
          streamObj.push(`data: ${JSON.stringify({ error: err.message })}\n\n`);
          streamObj.push(null);
        });

        return reply.send(streamObj);
      }

      const text = await llmChat({ messages, config });
      const assistantMessage = createAssistantMessage(text);
      
      if (chatId) {
        updateChatHistory(chatId, messages, assistantMessage);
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

function createAssistantMessage(content: string): Message {
  return {
    id: crypto.randomUUID(),
    role: 'assistant',
    content,
    timestamp: Date.now()
  };
}

/**
 * Helper to update chat history in the local state.
 */
function updateChatHistory(chatId: string, messages: Message[], assistantMessage: Message) {
  chatService.update(chatId, { messages: [...messages, assistantMessage] });
}