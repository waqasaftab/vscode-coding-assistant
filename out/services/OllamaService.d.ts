export interface OllamaModel {
    name: string;
    modified_at: string;
    size: number;
    digest: string;
    details: {
        format: string;
        family: string;
        families: string[] | null;
        parameter_size: string;
        quantization_level: string;
    };
}
export interface ChatMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}
export interface GenerateOptions {
    model: string;
    messages: ChatMessage[];
    stream?: boolean;
    temperature?: number;
    top_p?: number;
    num_ctx?: number;
}
export interface StreamToken {
    model: string;
    message: {
        role: string;
        content: string;
    };
    done: boolean;
    done_reason?: string;
}
export type TokenCallback = (token: string, done: boolean) => void;
export declare class OllamaService {
    private parsed;
    private logger;
    constructor(baseUrl?: string, logger?: (msg: string) => void);
    /**
     * Parse URL and replace 'localhost' with '127.0.0.1'.
     * VS Code extension host is Node.js on Windows where localhost → ::1 (IPv6) first;
     * Ollama only binds IPv4. Using 127.0.0.1 matches what works in plain Node.js.
     */
    private parseUrl;
    updateBaseUrl(url: string): void;
    isRunning(): Promise<boolean>;
    listModels(): Promise<OllamaModel[]>;
    chat(options: GenerateOptions, onToken?: TokenCallback): Promise<string>;
    pullModel(modelName: string, onProgress?: (status: string) => void): Promise<void>;
    private request;
    private streamRequest;
}
//# sourceMappingURL=OllamaService.d.ts.map