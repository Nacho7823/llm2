import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { LLMConfig } from 'shared/types/index.js';

export class LLMProviderFactory {
  public createProvider(config: LLMConfig, toolSchemas?: Map<string, any>) {
    const baseUrl = config.baseUrl || 'http://localhost:11434/v1';

    return createOpenAICompatible({
      name: config.provider || 'openai',
      apiKey: config.apiKey || 'not-needed',
      baseURL: baseUrl,
      fetch: async (url, options) => {
        if (options?.body && toolSchemas) {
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
            console.error('[LLMProviderFactory] Provider fetch error:', e);
          }
        }
        return fetch(url, options);
      }
    });
  }
}

export const llmProviderFactory = new LLMProviderFactory();
