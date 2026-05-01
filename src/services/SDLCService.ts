import { SDLCDefinition, SDLCPhase, SDLCState, SDLCType } from '../sdlc/types';
import { AgileSDLC } from '../sdlc/AgileSDLC';
import { WaterfallSDLC } from '../sdlc/WaterfallSDLC';
import { ScrumSDLC } from '../sdlc/ScrumSDLC';
import { KanbanSDLC } from '../sdlc/KanbanSDLC';

const SDLC_REGISTRY: Record<SDLCType, SDLCDefinition> = {
  agile: AgileSDLC,
  waterfall: WaterfallSDLC,
  scrum: ScrumSDLC,
  kanban: KanbanSDLC,
  spiral: AgileSDLC // fallback to Agile for spiral (similar iterative approach)
};

export class SDLCService {
  private currentSDLC: SDLCDefinition;
  private state: SDLCState;

  constructor(type: SDLCType = 'agile', savedState?: SDLCState) {
    this.currentSDLC = SDLC_REGISTRY[type];
    this.state = savedState ?? this.createInitialState(type);
  }

  private createInitialState(type: SDLCType): SDLCState {
    const firstPhase = SDLC_REGISTRY[type].phases[0];
    return {
      type,
      currentPhaseId: firstPhase.id,
      completedPhases: [],
      phaseData: {},
      startedAt: Date.now(),
      lastUpdated: Date.now()
    };
  }

  switchSDLC(type: SDLCType): void {
    this.currentSDLC = SDLC_REGISTRY[type];
    this.state = this.createInitialState(type);
  }

  getAvailableSDLCs(): Array<{ type: SDLCType; name: string; description: string }> {
    return Object.entries(SDLC_REGISTRY).map(([type, def]) => ({
      type: type as SDLCType,
      name: def.name,
      description: def.description
    }));
  }

  getCurrentPhase(): SDLCPhase | undefined {
    return this.currentSDLC.phases.find(p => p.id === this.state.currentPhaseId);
  }

  getAllPhases(): SDLCPhase[] {
    return this.currentSDLC.phases;
  }

  getSystemPrompt(): string {
    return this.currentSDLC.getSystemPrompt(this.state);
  }

  getPhasePrompt(projectContext: string): string {
    return this.currentSDLC.getPhasePrompt(this.state.currentPhaseId, projectContext);
  }

  advancePhase(): boolean {
    const current = this.getCurrentPhase();
    if (!current?.nextPhase) return false;

    if (!this.state.completedPhases.includes(this.state.currentPhaseId)) {
      this.state.completedPhases.push(this.state.currentPhaseId);
    }

    if (!this.state.phaseData[this.state.currentPhaseId]) {
      this.state.phaseData[this.state.currentPhaseId] = {
        phaseId: this.state.currentPhaseId,
        responses: [],
        artifacts: [],
        completedAt: Date.now(),
        notes: ''
      };
    }
    this.state.phaseData[this.state.currentPhaseId].completedAt = Date.now();

    this.state.currentPhaseId = current.nextPhase;
    this.state.lastUpdated = Date.now();
    return true;
  }

  goToPhase(phaseId: string): boolean {
    const phase = this.currentSDLC.phases.find(p => p.id === phaseId);
    if (!phase) return false;
    this.state.currentPhaseId = phaseId;
    this.state.lastUpdated = Date.now();
    return true;
  }

  recordPhaseArtifact(artifact: string): void {
    const phaseId = this.state.currentPhaseId;
    if (!this.state.phaseData[phaseId]) {
      this.state.phaseData[phaseId] = { phaseId, responses: [], artifacts: [], notes: '' };
    }
    this.state.phaseData[phaseId].artifacts.push(artifact);
    this.state.lastUpdated = Date.now();
  }

  recordPhaseResponse(response: string): void {
    const phaseId = this.state.currentPhaseId;
    if (!this.state.phaseData[phaseId]) {
      this.state.phaseData[phaseId] = { phaseId, responses: [], artifacts: [], notes: '' };
    }
    this.state.phaseData[phaseId].responses.push(response.substring(0, 500));
    this.state.lastUpdated = Date.now();
  }

  getProgress(): { current: number; total: number; percentage: number; phaseName: string } {
    const total = this.currentSDLC.phases.length;
    const currentIndex = this.currentSDLC.phases.findIndex(p => p.id === this.state.currentPhaseId);
    const current = Math.max(0, currentIndex);
    return {
      current: current + 1,
      total,
      percentage: Math.round((current / total) * 100),
      phaseName: this.getCurrentPhase()?.name ?? ''
    };
  }

  getSDLCName(): string { return this.currentSDLC.name; }
  getSDLCType(): SDLCType { return this.state.type; }
  getState(): SDLCState { return this.state; }

  setState(state: SDLCState): void {
    this.state = state;
    this.currentSDLC = SDLC_REGISTRY[state.type];
  }

  buildContextString(): string {
    const phase = this.getCurrentPhase();
    const progress = this.getProgress();
    const completedData = this.state.completedPhases
      .map(id => {
        const p = this.currentSDLC.phases.find(ph => ph.id === id);
        const data = this.state.phaseData[id];
        return p ? `- ${p.name} (completed)${data?.artifacts.length ? `: artifacts [${data.artifacts.slice(-3).join(', ')}]` : ''}` : '';
      })
      .filter(Boolean)
      .join('\n');

    return `## SDLC Context
**Methodology:** ${this.currentSDLC.name}
**Current Phase:** ${phase?.name ?? 'Unknown'} (${progress.current}/${progress.total})
**Progress:** ${progress.percentage}%

${completedData ? `**Completed Phases:**\n${completedData}` : ''}

**Current Phase Objectives:**
${phase?.objectives.map(o => `- ${o}`).join('\n') ?? ''}

**Expected Deliverables:**
${phase?.deliverables.map(d => `- ${d}`).join('\n') ?? ''}`;
  }
}
