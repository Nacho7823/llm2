export interface ToolCall {
  id: string;
  name: string;
  args: any;
  result?: any;
  state: 'calling' | 'result' | 'error';
  timestamp: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  toolCalls?: ToolCall[];
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface LLMConfig {
  provider: string;
  model: string;
  apiKey?: string;
  baseUrl?: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface LLMRequest {
  chatId?: string;
  messages: Message[];
  config: LLMConfig;
  stream?: boolean;
}

export interface LLMChatOptions {
  messages: Message[];
  config: LLMConfig;
  tools?: any[];
  toolChoice?: any;
  onlyExternalTools?: boolean;
}

export interface LLMResponse {
  message: Message;
}