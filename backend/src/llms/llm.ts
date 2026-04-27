import type { Message } from 'shared/types';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { generateText, streamText, jsonSchema, stepCountIs } from 'ai';
import type { LLMConfig } from '../config.js';
import { resolveApiKey, resolveBaseUrl, getConfig } from '../config.js';
import { getMCPToolsForLLM, executeMCPTool } from '../apis/mcpApi.js';


export interface LLMChatOptions {
  messages: Message[];
  config: LLMConfig;
}

function createProvider(config: LLMConfig) {
  const providerName = config.provider || 'openai';
  
  const defaultConfig = getConfig();
  const apiKey = config.apiKey || defaultConfig.llm.apiKey || resolveApiKey(providerName, undefined);
  const baseUrl = config.baseUrl || defaultConfig.llm.baseUrl || resolveBaseUrl(providerName, undefined);
  const model = config.model || defaultConfig.llm.model || 'gpt-4o';
  
  console.log('[LLM] Provider config:', { 
    providerName, 
    apiKey: apiKey ? 'set' : 'empty', 
    baseUrl,
    model
  });

  return createOpenAICompatible({
    name: providerName,
    apiKey: apiKey,
    baseURL: baseUrl
  });
}

function getModel(config: LLMConfig): string {
  const defaultConfig = getConfig();
  return config.model || defaultConfig.llm.model || 'gpt-4o';
}

async function buildTools() {
  const mcpTools = await getMCPToolsForLLM();
  console.log('[LLM] MCP Tools found:', mcpTools.length, mcpTools.map(t => t.name));

  const tools = mcpTools.reduce((acc, t) => {
    acc[t.name] = {
      description: t.description,
      inputSchema: jsonSchema(t.inputSchema),
      execute: async (args: Record<string, unknown>) => {
        try {
          const result = await executeMCPTool(t.name, args);
          const resultStr = typeof result === 'string' ? result : JSON.stringify(result);
          
          // Limit to ~10k characters to prevent context overflow safely
          const MAX_CHARS = 10000; 
          
          if (resultStr && resultStr.length > MAX_CHARS) {
            console.warn(`[LLM] Tool ${t.name} output truncated from ${resultStr.length} to ${MAX_CHARS} chars`);
            return resultStr.substring(0, MAX_CHARS) + `\n\n... [OUTPUT TRUNCATED: The result was too large (${resultStr.length} characters) and has been truncated to fit in context. Please use more specific queries or filters.]`;
          }
          
          return result;
        } catch (error) {
          return { error: error instanceof Error ? error.message : String(error) };
        }
      }
    };
    return acc;
  }, {} as Record<string, {
    description: string;
    inputSchema: ReturnType<typeof jsonSchema>;
    execute: (args: Record<string, unknown>) => Promise<unknown>;
  }>);

  const systemMessage = mcpTools.length > 0
    ? `You have access to the following tools:\n${mcpTools.map(t => `- ${t.name}: ${t.description}`).join('\n')}\n\nUse these tools when appropriate to answer the user's question.`
    : undefined;

  return {
    tools: Object.keys(tools).length > 0 ? tools : undefined,
    systemMessage
  };
}

// Helper to prevent bloated history
function truncateHistory(messages: Message[]): Array<{ role: 'system' | 'user' | 'assistant', content: string }> {
  return messages.map(m => {
    let content = m.content || '';
    if (typeof content === 'string' && content.length > 15000) {
      content = content.substring(0, 15000) + '\n\n... [MESSAGE TRUNCATED DUE TO LENGTH]';
    }
    return { role: m.role, content };
  });
}

export async function chat({ messages, config }: LLMChatOptions): Promise<string> {
  const provider = createProvider(config);

  try {
    const { tools, systemMessage } = await buildTools();

    const allMessages = [
      ...(systemMessage ? [{ role: 'system' as const, content: systemMessage }] : []),
      ...truncateHistory(messages)
    ];

    const result = await generateText({
      model: provider(getModel(config)),
      messages: allMessages,
      tools,
      stopWhen: stepCountIs(9999) // Essentially unlimited tool calls
    });

    if (!result.text && result.steps && result.steps.length > 0) {
      return `[Agent completed ${result.steps.length} steps using tools but did not produce a final text response. You may need to refine your instructions.]`;
    }

    return result.text;
  } catch (error) {
    console.error('LLM Error:', error);
    throw new Error(error instanceof Error ? error.message : 'LLM request failed');
  }
}

export async function streamChat(
  { messages, config }: LLMChatOptions,
  onChunk: (chunk: string) => void
): Promise<string> {
  const provider = createProvider(config);

  const { tools, systemMessage } = await buildTools();

  const allMessages = [
    ...(systemMessage ? [{ role: 'system' as const, content: systemMessage }] : []),
    ...truncateHistory(messages)
  ];

  const result = streamText({
    model: provider(getModel(config)),
    messages: allMessages,
    tools,
    stopWhen: stepCountIs(9999) // Essentially unlimited tool calls
  });

  let fullText = '';
  for await (const chunk of result.textStream) {
    fullText += chunk;
    onChunk(chunk);
  }

  return fullText;
}

export default { chat, streamChat };
