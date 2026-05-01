import * as vscode from 'vscode';
import { ProjectState, ProjectRequirement, SDLCState } from '../sdlc/types';
import { SDLCType } from '../sdlc/types';
export declare class ProjectManager {
    private context;
    private state;
    private statePath;
    private workspaceRoot;
    constructor(context: vscode.ExtensionContext);
    private loadState;
    private createEmptyState;
    saveState(): void;
    resetProject(sdlcType: SDLCType): void;
    updateBasicInfo(info: Partial<Pick<ProjectState, 'name' | 'description' | 'techStack' | 'targetAudience' | 'architecture'>>): void;
    addRequirement(req: Omit<ProjectRequirement, 'id'>): ProjectRequirement;
    updateRequirement(id: string, updates: Partial<ProjectRequirement>): void;
    removeRequirement(id: string): void;
    updateSDLCState(sdlcState: SDLCState): void;
    getState(): ProjectState;
    getSummary(): string;
    isInitialized(): boolean;
    extractAndUpdateFromConversation(assistantMessage: string): void;
    private generateId;
}
//# sourceMappingURL=ProjectManager.d.ts.map