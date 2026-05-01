import { SDLCPhase, SDLCState, SDLCType } from '../sdlc/types';
export declare class SDLCService {
    private currentSDLC;
    private state;
    constructor(type?: SDLCType, savedState?: SDLCState);
    private createInitialState;
    switchSDLC(type: SDLCType): void;
    getAvailableSDLCs(): Array<{
        type: SDLCType;
        name: string;
        description: string;
    }>;
    getCurrentPhase(): SDLCPhase | undefined;
    getAllPhases(): SDLCPhase[];
    getSystemPrompt(): string;
    getPhasePrompt(projectContext: string): string;
    advancePhase(): boolean;
    goToPhase(phaseId: string): boolean;
    recordPhaseArtifact(artifact: string): void;
    recordPhaseResponse(response: string): void;
    getProgress(): {
        current: number;
        total: number;
        percentage: number;
        phaseName: string;
    };
    getSDLCName(): string;
    getSDLCType(): SDLCType;
    getState(): SDLCState;
    setState(state: SDLCState): void;
    buildContextString(): string;
}
//# sourceMappingURL=SDLCService.d.ts.map