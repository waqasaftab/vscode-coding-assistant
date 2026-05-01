export type SDLCType = 'agile' | 'waterfall' | 'scrum' | 'kanban' | 'spiral';
export interface SDLCPhase {
    id: string;
    name: string;
    description: string;
    objectives: string[];
    deliverables: string[];
    prompts: string[];
    nextPhase?: string;
}
export interface SDLCState {
    type: SDLCType;
    currentPhaseId: string;
    completedPhases: string[];
    phaseData: Record<string, PhaseData>;
    startedAt: number;
    lastUpdated: number;
}
export interface PhaseData {
    phaseId: string;
    responses: string[];
    artifacts: string[];
    completedAt?: number;
    notes: string;
}
export interface SDLCDefinition {
    type: SDLCType;
    name: string;
    description: string;
    phases: SDLCPhase[];
    getSystemPrompt(state: SDLCState): string;
    getPhasePrompt(phaseId: string, projectContext: string): string;
}
export interface ProjectRequirement {
    id: string;
    title: string;
    description: string;
    priority: 'high' | 'medium' | 'low';
    status: 'pending' | 'in-progress' | 'done';
    userStory?: string;
    acceptanceCriteria: string[];
}
export interface ProjectState {
    id: string;
    name: string;
    description: string;
    techStack: string[];
    targetAudience: string;
    requirements: ProjectRequirement[];
    architecture: string;
    sdlcState: SDLCState;
    createdAt: number;
    updatedAt: number;
}
//# sourceMappingURL=types.d.ts.map