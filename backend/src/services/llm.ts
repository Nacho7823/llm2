import { generateText, streamText, stepCountIs } from 'ai';
import { mcpService } from './MCPService.js';
import { getConfig } from '../config.js';
import { LLMConfig, Message, LLMChatOptions } from 'shared/types/index.js';
import { createSDKTool, executeTool } from '../utils/llmTools.js';
import { llmProviderFactory } from '../utils/LLMProviderFactory.js';
import { systemTools } from '../utils/SystemTools.js';

/**
 * Orchestrates the tool set for a given request.
 */
async function buildTools(
  config: LLMConfig,
  toolSchemas: Map<string, any>,
  dynamicTools: any[] = [], 
  onlyExternalTools: boolean = false
) {
  const tools: Record<string, any> = {};

  // 1. System Tools
  if (!onlyExternalTools) {
    for (const st of systemTools) {
      toolSchemas.set(st.name, st.parameters);
      tools[st.name] = createSDKTool(st.description, st.parameters, st.execute);
    }
  }

  // 2. MCP Tools
  const mcpToolsList = await mcpService.getToolsForLLM();
  const toolsToInject = onlyExternalTools 
    ? mcpToolsList.filter(t => t.name.startsWith('websearch_') || t.name.startsWith('exa-remote_'))
    : mcpToolsList;

  for (const t of toolsToInject) {
    toolSchemas.set(t.name, t.inputSchema);
    // Use executeTool from utils to ensure truncation and safe error handling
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
    systemMessage: onlyExternalTools ? undefined : (config.systemPrompt || 'You are a helpful assistant.')
  };
}

function prepareMessages(options: LLMChatOptions, systemMessage?: string) {
  console.log('[LLM] Preparing messages with systemMessage:', systemMessage);
  const history = options.messages.slice(-12).map((m: Message) => ({
    role: m.role as 'system' | 'user' | 'assistant',
    content: m.content
  }));

  const messages = [
    ...(systemMessage ? [{ role: 'system' as const, content: systemMessage }] : []),
    ...history
  ];
  
  console.log('[LLM] Final messages count:', messages.length);
  return messages;
}

export async function chat(options: LLMChatOptions): Promise<string> {
  const { config, tools: dynamicTools, onlyExternalTools, toolChoice } = options;
  const toolSchemas = new Map<string, any>();
  const provider = llmProviderFactory.createProvider(config, toolSchemas);

  try {
    const { tools, systemMessage } = await buildTools(config, toolSchemas, dynamicTools, onlyExternalTools);
    const messages = prepareMessages(options, systemMessage);

    const result = await generateText({
      model: provider(config.model || getConfig().llm.model || 'gpt-4o'),
      messages,
      tools,
      toolChoice,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      maxSteps: 10,
      stopWhen: stepCountIs(999) 
    } as any);

    return result.text || (result.steps?.length > 0 ? `[Agent completed ${result.steps.length} steps]` : '');
  } catch (error) {
    console.error('[LLM] Chat error:', error);
    throw error;
  }
}

export async function streamChat(
  options: LLMChatOptions,
  onChunk: (chunk: string, type?: 'text' | 'reasoning') => void,
  onToolEvent?: (event: { type: 'call' | 'result', data: any }) => void
): Promise<string> {
  const { config, tools: dynamicTools, onlyExternalTools, toolChoice } = options;
  const toolSchemas = new Map<string, any>();
  const provider = llmProviderFactory.createProvider(config, toolSchemas);

  try {
    const { tools, systemMessage } = await buildTools(config, toolSchemas, dynamicTools, onlyExternalTools);
    const messages = prepareMessages(options, systemMessage);

    const result = streamText({
      model: provider(config.model || getConfig().llm.model || 'gpt-4o'),
      messages,
      tools,
      toolChoice,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      maxSteps: 10,
      onStepFinish: (step) => {
        if (step.toolCalls) {
          step.toolCalls.forEach(tc => {
            onToolEvent?.({ type: 'call', data: tc });
          });
        }
        if (step.toolResults) {
          step.toolResults.forEach(tr => {
            onToolEvent?.({ type: 'result', data: tr });
          });
        }
      },
      stopWhen: stepCountIs(999)
    } as any);

    let fullText = '';
    
    // Capture reasoning/thinking if available in the stream
    for await (const part of result.fullStream as any) {
      if (part.type === 'text-delta' || part.type === 'text') {
        const text = part.textDelta || part.text || '';
        if (text) {
          fullText += text;
          onChunk(text, 'text');
        }
      } else if (part.type === 'reasoning-delta' || part.type === 'reasoning') {
        const reasoning = part.reasoningDelta || part.textDelta || part.text || '';
        if (reasoning) {
          onChunk(reasoning, 'reasoning');
        }
      }
    }
    
    return fullText;
  } catch (error) {
    console.error('[LLM] StreamChat error:', error);
    throw error;
  }
}


