import * as vscode from 'vscode';
import { KnowledgeGraphService } from '../services/KnowledgeGraphService';
import { ProjectManager } from '../services/ProjectManager';
export declare class ChatPanel {
    private readonly context;
    static currentPanel: ChatPanel | undefined;
    private static readonly viewType;
    private static readonly outputChannel;
    private readonly panel;
    private readonly ollama;
    private readonly knowledgeGraph;
    private readonly projectManager;
    private sdlcService;
    private codeGenerator;
    private chatHistory;
    private selectedModel;
    private disposables;
    private log;
    static createOrShow(context: vscode.ExtensionContext, projectManager: ProjectManager, knowledgeGraph: KnowledgeGraphService): void;
    private constructor();
    private initializeWebview;
    private sendWelcomeMessage;
    private handleWebviewMessage;
    private handleTestConnection;
    private handleUserMessage;
    private refreshModels;
    private handleSDLCChange;
    private handleAdvancePhase;
    private handleGoToPhase;
    private handleRebuildKnowledgeGraph;
    private handleNewProject;
    private handleOpenFile;
    private postMessage;
    private getHtml;
    private dispose;
}
//# sourceMappingURL=ChatPanel.d.ts.map