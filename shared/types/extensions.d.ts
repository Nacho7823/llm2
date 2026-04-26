export type ExtensionState = 'discover' | 'validate' | 'load' | 'enable' | 'disable' | 'unload' | 'error';
export interface Extension {
    id: string;
    name: string;
    description: string;
    version: string;
    enabled: boolean;
    state: ExtensionState;
}
export interface ExtensionManifest {
    id: string;
    name: string;
    version: string;
    description: string;
    author?: string;
    enabled: boolean;
    dependencies?: string[];
    config?: ExtensionConfigSchema;
    ui?: ExtensionUISchema;
    mcp?: MCPConfigSchema;
}
export interface ExtensionConfigSchema {
    schema: unknown;
    defaults: Record<string, unknown>;
}
export interface ExtensionUISchema {
    route: string;
    title: string;
}
export interface MCPConfigSchema {
    version: string;
}
export type ExtensionContext = FilesystemAPI | BashAPI | LLMAPI | EventBusAPI | LoggerAPI | ConfigAPI | ExtensionInfo;
export interface FilesystemAPI {
    read(path: string): Promise<string>;
    write(path: string, content: string): Promise<void>;
    exists(path: string): Promise<boolean>;
    list(dir: string): Promise<string[]>;
    mkdir(dir: string): Promise<void>;
    rm(path: string): Promise<void>;
    stat(path: string): Promise<FileStat>;
}
export interface FileStat {
    size: number;
    isDirectory: boolean;
    isFile: boolean;
    mtime: number;
}
export interface BashAPI {
    exec(command: string, options?: ExecOptions): Promise<ExecResult>;
    spawn(command: string, args: string[], onData: (data: string) => void): void;
}
export interface ExecOptions {
    cwd?: string;
    env?: Record<string, string>;
    timeout?: number;
}
export interface ExecResult {
    stdout: string;
    stderr: string;
    exitCode: number;
}
export interface LLMAPI {
    chat(messages: Message[], options?: ChatOptions): Promise<string>;
    streamChat(messages: Message[], onChunk: (chunk: string) => void): Promise<void>;
}
export interface ChatOptions {
    model?: string;
    temperature?: number;
    maxTokens?: number;
}
export interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: number;
}
export interface EventBusAPI {
    emit(event: string, data: unknown): void;
    on(event: string, handler: (data: unknown) => void): void;
    off(event: string, handler: (data: unknown) => void): void;
}
export interface LoggerAPI {
    info(msg: string, ...args: unknown[]): void;
    warn(msg: string, ...args: unknown[]): void;
    error(msg: string, ...args: unknown[]): void;
    debug(msg: string, ...args: unknown[]): void;
}
export interface ConfigAPI {
    get(key: string): unknown;
    set(key: string, value: unknown): void;
}
export interface ExtensionInfo {
    id: string;
    version: string;
}
export interface ExtensionAction {
    id: string;
    extensionId: string;
    type: string;
    payload: unknown;
}
export interface ExtensionResult {
    actionId: string;
    success: boolean;
    data?: unknown;
    error?: string;
}
