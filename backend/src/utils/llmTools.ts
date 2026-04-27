import { jsonSchema } from 'ai';
import { mcpService } from '../services/MCPService.js';

/**
 * Executes an MCP tool with standardized truncation and error handling.
 */
export async function executeTool(name: string, args: Record<string, unknown>): Promise<any> {
  try {
    const result = await mcpService.executeTool(name, args);
    const resultStr = typeof result === 'string' ? result : JSON.stringify(result);
    
    const MAX_CHARS = 10000; 
    if (resultStr && resultStr.length > MAX_CHARS) {
      console.warn(`[LLM] Tool ${name} output truncated`);
      return resultStr.substring(0, MAX_CHARS) + `\n\n... [OUTPUT TRUNCATED]`;
    }
    
    return result;
  } catch (error) {
    console.error(`[LLM] Error executing tool ${name}:`, error);
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Creates a tool definition compatible with the AI SDK.
 */
export function createSDKTool(description: string, schema: any, execute?: (args: any) => Promise<any>) {
  return {
    description,
    parameters: jsonSchema(schema),
    execute
  };
}
