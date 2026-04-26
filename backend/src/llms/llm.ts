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
      execute: async (args: Record<string, unknown>) => executeMCPTool(t.name, args)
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

export async function chat({ messages, config }: LLMChatOptions): Promise<string> {
  const provider = createProvider(config);

  try {
    const { tools, systemMessage } = await buildTools();

    const allMessages = [
      ...(systemMessage ? [{ role: 'system' as const, content: systemMessage }] : []),
      ...messages.map(m => ({ role: m.role, content: m.content }))
    ];

    const result = await generateText({
      model: provider(getModel(config)),
      messages: allMessages,
      tools,
      stopWhen: stepCountIs(5)
    });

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
    ...messages.map(m => ({ role: m.role, content: m.content }))
  ];

  const result = streamText({
    model: provider(getModel(config)),
    messages: allMessages,
    tools,
    stopWhen: stepCountIs(5)
  });

  let fullText = '';
  for await (const chunk of result.textStream) {
    fullText += chunk;
    onChunk(chunk);
  }

  return fullText;
}

export default { chat, streamChat };
