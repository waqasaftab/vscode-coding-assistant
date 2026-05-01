import { OllamaService, ChatMessage } from './OllamaService';
import { KnowledgeGraphService } from './KnowledgeGraphService';
import { SDLCService } from './SDLCService';
import { ProjectManager } from './ProjectManager';
export interface CodeBlock {
    language: string;
    filename: string;
    content: string;
}
export interface GenerationResult {
    codeBlocks: CodeBlock[];
    explanation: string;
    filesWritten: string[];
    errors: string[];
}
export type OnTokenFn = (token: string, done: boolean) => void;
export declare class CodeGenerator {
    private ollama;
    private knowledgeGraph;
    private sdlcService;
    private projectManager;
    constructor(ollama: OllamaService, knowledgeGraph: KnowledgeGraphService, sdlcService: SDLCService, projectManager: ProjectManager);
    buildSystemPrompt(): string;
    buildMessages(userMessage: string, chatHistory: ChatMessage[]): Promise<ChatMessage[]>;
    generate(userMessage: string, chatHistory: ChatMessage[], model: string, onToken?: OnTokenFn): Promise<GenerationResult>;
    private extractCodeBlocks;
    private extractExplanation;
    private writeCodeFile;
    getContextSizeEstimate(): number;
}
//# sourceMappingURL=CodeGenerator.d.ts.map