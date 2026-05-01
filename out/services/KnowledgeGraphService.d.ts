import * as vscode from 'vscode';
export interface FunctionInfo {
    name: string;
    params: string[];
    returnType: string;
    startLine: number;
    calledFunctions: string[];
    isExported: boolean;
    isAsync: boolean;
}
export interface ClassInfo {
    name: string;
    methods: string[];
    extends?: string;
    implements?: string[];
    startLine: number;
    isExported: boolean;
}
export interface ImportInfo {
    source: string;
    imports: string[];
    isDefault: boolean;
}
export interface KnowledgeNode {
    filePath: string;
    relativePath: string;
    language: string;
    functions: FunctionInfo[];
    classes: ClassInfo[];
    imports: ImportInfo[];
    exports: string[];
    variables: string[];
    lastModified: number;
    fileHash: string;
    description: string;
}
export interface GraphEdge {
    from: string;
    to: string;
    type: 'imports' | 'calls' | 'extends' | 'implements' | 'uses';
    symbol: string;
}
export interface KnowledgeGraph {
    version: string;
    projectRoot: string;
    projectDescription: string;
    requirements: string[];
    architecture: string;
    techStack: string[];
    nodes: Record<string, KnowledgeNode>;
    edges: GraphEdge[];
    lastFullBuild: number;
    lastUpdated: number;
    sdlcPhase: string;
    sdlcType: string;
}
export declare class KnowledgeGraphService {
    private context;
    private graph;
    private workspaceRoot;
    private graphPath;
    private watcher?;
    private pendingUpdates;
    private updateTimer?;
    constructor(context: vscode.ExtensionContext);
    private createEmptyGraph;
    private loadGraph;
    saveGraph(): void;
    private setupFileWatcher;
    private scheduleUpdate;
    private processPendingUpdates;
    private removeNode;
    buildFullGraph(): Promise<void>;
    private getAllSourceFiles;
    private updateNode;
    private parseFile;
    private parseTS;
    private extractClassMethods;
    private extractFunctionCalls;
    private parsePython;
    private parseJava;
    private parseGo;
    private rebuildEdges;
    private resolveImport;
    private simpleHash;
    updateProjectMeta(data: Partial<Pick<KnowledgeGraph, 'projectDescription' | 'requirements' | 'architecture' | 'techStack' | 'sdlcPhase' | 'sdlcType'>>): void;
    getContextSummary(focusFile?: string): string;
    getFileContext(filePath: string): string;
    private groupByDirectory;
    getGraph(): KnowledgeGraph;
    getNodeCount(): number;
    addGeneratedFile(relativePath: string, content: string, language: string): void;
    dispose(): void;
}
//# sourceMappingURL=KnowledgeGraphService.d.ts.map