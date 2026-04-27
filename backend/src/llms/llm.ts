import { generateText, streamText, stepCountIs } from 'ai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { getMCPToolsForLLM } from '../apis/mcpApi.js';
import { getConfig } from '../config.js';
import { LLMConfig, Message } from 'shared/types/index.js';
import { executeTool, createSDKTool } from '../utils/llmTools.js';

const toolSchemas = new Map<string, any>();

export interface LLMChatOptions {
  messages: Message[];
  config: LLMConfig;
  tools?: any[];
  toolChoice?: any;
  onlyExternalTools?: boolean;
}

/**
 * Creates an OpenAI-compatible provider with schema restoration.
 */
function createProvider(config: LLMConfig) {
  const baseUrl = config.baseUrl || 'http://localhost:11434/v1';

  return createOpenAICompatible({
    name: config.provider || 'openai',
    apiKey: config.apiKey || 'not-needed',
    baseURL: baseUrl,
    fetch: async (url, options) => {
      if (options?.body) {
        try {
          const body = JSON.parse(options.body as string);
          if (body.tools) {
            body.tools.forEach((t: any) => {
              if (t.function && toolSchemas.has(t.function.name)) {
                t.function.parameters = toolSchemas.get(t.function.name);
              }
            });
            options.body = JSON.stringify(body);
          }
        } catch (e) {
          console.error('[LLM] Provider fetch error:', e);
        }
      }
      return fetch(url, options);
    }
  });
}

/**
 * Orchestrates the tool set for a given request.
 */
async function buildTools(dynamicTools: any[] = [], onlyExternalTools: boolean = false) {
  const tools: Record<string, any> = {};
  toolSchemas.clear();

  const mcpToolsList = await getMCPToolsForLLM();
  
  // 1. System Tools
  if (!onlyExternalTools) {
    const webGetSchema = {
      type: 'object',
      properties: { url: { type: 'string', description: 'The URL to fetch' } },
      required: ['url']
    };
    toolSchemas.set('web_get', webGetSchema);
    tools['web_get'] = createSDKTool('Fetch content from a URL', webGetSchema, async ({ url }) => {
      try {
        const response = await fetch(url);
        return (await response.text()).substring(0, 5000);
      } catch (error) {
        return `Error: ${error instanceof Error ? error.message : String(error)}`;
      }
    });
  }

  // 2. MCP Tools (Filtered for pure mode)
  const toolsToInject = onlyExternalTools 
    ? mcpToolsList.filter(t => t.name.startsWith('websearch_') || t.name.startsWith('exa-remote_'))
    : mcpToolsList;

  for (const t of toolsToInject) {
    toolSchemas.set(t.name, t.inputSchema);
    tools[t.name] = createSDKTool(t.description, t.inputSchema, (args) => executeTool(t.name, args));
  }

  // 3. Dynamic Tools
  if (dynamicTools && Array.isArray(dynamicTools)) {
    for (const dt of dynamicTools) {
      const name = dt.function?.name || dt.name;
      if (!name) continue;

      const schema = dt.function?.parameters || dt.parameters || { type: 'object', properties: {} };
      toolSchemas.set(name, schema);
      
      const mcpMatch = mcpToolsList.find(t => t.name === name);
      tools[name] = createSDKTool(
        dt.function?.description || dt.description,
        schema,
        mcpMatch ? (args) => executeTool(mcpMatch.name, args) : undefined
      );
    }
  }

  return {
    tools,
    systemMessage: onlyExternalTools ? undefined : 'You are a helpful assistant with access to tools.'
  };
}

function prepareMessages(options: LLMChatOptions, systemMessage?: string) {
  const history = options.messages.slice(-12).map(m => ({
    role: m.role as 'system' | 'user' | 'assistant',
    content: m.content
  }));

  return [
    ...(systemMessage ? [{ role: 'system' as const, content: systemMessage }] : []),
    ...history
  ];
}

export async function chat(options: LLMChatOptions): Promise<string> {
  const { config, tools: dynamicTools, onlyExternalTools, toolChoice } = options;
  const provider = createProvider(config);

  try {
    const { tools, systemMessage } = await buildTools(dynamicTools, onlyExternalTools);
    const messages = prepareMessages(options, systemMessage);

    const result = await generateText({
      model: provider(config.model || getConfig().llm.model || 'gpt-4o'),
      messages,
      tools,
      toolChoice,
      stopWhen: stepCountIs(999) 
    });

    return result.text || (result.steps?.length > 0 ? `[Agent completed ${result.steps.length} steps]` : '');
  } catch (error) {
    console.error('[LLM] Chat error:', error);
    throw error;
  }
}

export async function streamChat(
  options: LLMChatOptions,
  onChunk: (chunk: string) => void
): Promise<string> {
  const { config, tools: dynamicTools, onlyExternalTools, toolChoice } = options;
  const provider = createProvider(config);

  try {
    const { tools, systemMessage } = await buildTools(dynamicTools, onlyExternalTools);
    const messages = prepareMessages(options, systemMessage);

    const result = streamText({
      model: provider(config.model || getConfig().llm.model || 'gpt-4o'),
      messages,
      tools,
      toolChoice,
      stopWhen: stepCountIs(999)
    });

    let fullText = '';
    for await (const chunk of result.textStream) {
      fullText += chunk;
      onChunk(chunk);
    }
    return fullText;
  } catch (error) {
    console.error('[LLM] StreamChat error:', error);
    throw error;
  }
}
