export type Theme = 'light' | 'dark';
export interface AppConfig {
    llm: LLMConfig;
    extensions: ExtensionsConfig;
    ui: UIConfig;
    mcp: MCPConfig;
}
export interface LLMConfig {
    provider: string;
    model: string;
    apiKey?: string;
    baseUrl?: string;
}
export interface ExtensionsConfig {
    enabled: string[];
    disabled: string[];
}
export interface UIConfig {
    theme: Theme;
    language: string;
}
export interface ConfigUpdate {
    key: string;
    value: unknown;
}
export interface MCPServer {
    type: 'remote' | 'local';
    name: string;
    url?: string;
    command?: string[];
    headers?: Record<string, string>;
    enabled: boolean;
}
export interface MCPConfig {
    servers: Record<string, MCPServer>;
}
