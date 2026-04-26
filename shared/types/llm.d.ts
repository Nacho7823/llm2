export interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: number;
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
}
export interface LLMRequest {
    messages: Message[];
    config: LLMConfig;
    stream?: boolean;
}
export interface LLMResponse {
    message: Message;
}
