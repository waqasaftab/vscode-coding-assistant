import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { ProjectState, ProjectRequirement, SDLCState } from '../sdlc/types';
import { SDLCType } from '../sdlc/types';

const STATE_FILE = '.ai-assistant/project-state.json';

export class ProjectManager {
  private state: ProjectState;
  private statePath: string;
  private workspaceRoot: string;

  constructor(private context: vscode.ExtensionContext) {
    this.workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
    this.statePath = path.join(this.workspaceRoot, STATE_FILE);
    this.state = this.loadState();
  }

  private loadState(): ProjectState {
    if (fs.existsSync(this.statePath)) {
      try {
        const raw = fs.readFileSync(this.statePath, 'utf-8');
        return JSON.parse(raw) as ProjectState;
      } catch { /* fall through */ }
    }
    return this.createEmptyState();
  }

  private createEmptyState(): ProjectState {
    const sdlcType: SDLCType = vscode.workspace.getConfiguration('aiAssistant').get<SDLCType>('defaultSDLC', 'agile');
    return {
      id: this.generateId(),
      name: '',
      description: '',
      techStack: [],
      targetAudience: '',
      requirements: [],
      architecture: '',
      sdlcState: {
        type: sdlcType,
        currentPhaseId: '',
        completedPhases: [],
        phaseData: {},
        startedAt: Date.now(),
        lastUpdated: Date.now()
      },
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
  }

  saveState(): void {
    const dir = path.dirname(this.statePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    this.state.updatedAt = Date.now();
    fs.writeFileSync(this.statePath, JSON.stringify(this.state, null, 2), 'utf-8');
  }

  resetProject(sdlcType: SDLCType): void {
    this.state = this.createEmptyState();
    this.state.sdlcState.type = sdlcType;
    this.saveState();
  }

  updateBasicInfo(info: Partial<Pick<ProjectState, 'name' | 'description' | 'techStack' | 'targetAudience' | 'architecture'>>): void {
    Object.assign(this.state, info);
    this.saveState();
  }

  addRequirement(req: Omit<ProjectRequirement, 'id'>): ProjectRequirement {
    const newReq: ProjectRequirement = { id: this.generateId(), ...req };
    this.state.requirements.push(newReq);
    this.saveState();
    return newReq;
  }

  updateRequirement(id: string, updates: Partial<ProjectRequirement>): void {
    const idx = this.state.requirements.findIndex(r => r.id === id);
    if (idx >= 0) {
      this.state.requirements[idx] = { ...this.state.requirements[idx], ...updates };
      this.saveState();
    }
  }

  removeRequirement(id: string): void {
    this.state.requirements = this.state.requirements.filter(r => r.id !== id);
    this.saveState();
  }

  updateSDLCState(sdlcState: SDLCState): void {
    this.state.sdlcState = sdlcState;
    this.saveState();
  }

  getState(): ProjectState { return this.state; }

  getSummary(): string {
    const reqs = this.state.requirements;
    const done = reqs.filter(r => r.status === 'done').length;
    const inProg = reqs.filter(r => r.status === 'in-progress').length;

    const parts: string[] = [
      `## Project: ${this.state.name || 'Untitled Project'}`,
    ];

    if (this.state.description) {
      parts.push(`**Description:** ${this.state.description}`);
    }

    if (this.state.targetAudience) {
      parts.push(`**Target Audience:** ${this.state.targetAudience}`);
    }

    if (this.state.techStack.length > 0) {
      parts.push(`**Tech Stack:** ${this.state.techStack.join(', ')}`);
    }

    if (this.state.architecture) {
      parts.push(`\n**Architecture:**\n${this.state.architecture}`);
    }

    if (reqs.length > 0) {
      parts.push(`\n**Requirements (${done}/${reqs.length} done, ${inProg} in-progress):**`);
      const highPri = reqs.filter(r => r.priority === 'high');
      for (const req of highPri.slice(0, 10)) {
        const icon = req.status === 'done' ? '✓' : req.status === 'in-progress' ? '→' : '○';
        parts.push(`- [${icon}] **${req.title}** (${req.priority}): ${req.description.substring(0, 100)}`);
      }
      if (reqs.length > 10) {
        parts.push(`... and ${reqs.length - 10} more requirements`);
      }
    }

    return parts.join('\n');
  }

  isInitialized(): boolean {
    return !!(this.state.name || this.state.description);
  }

  extractAndUpdateFromConversation(assistantMessage: string): void {
    // Extract tech stack mentions
    const techPatterns = [
      /(?:using|built with|technology stack|tech stack|framework)[:\s]+([^\n.]+)/gi,
      /(?:React|Vue|Angular|Next\.js|Express|FastAPI|Django|Flask|Spring|Laravel)\b/g,
      /(?:TypeScript|JavaScript|Python|Java|Go|Rust|C#|PHP|Ruby)\b/g,
      /(?:PostgreSQL|MySQL|MongoDB|Redis|SQLite|Firebase)\b/g,
      /(?:Docker|Kubernetes|AWS|Azure|GCP|Vercel|Netlify)\b/g
    ];

    const foundTech = new Set<string>(this.state.techStack);
    for (const pattern of techPatterns) {
      const matches = assistantMessage.matchAll(new RegExp(pattern.source, 'gi'));
      for (const match of matches) {
        const tech = match[1] ?? match[0];
        if (tech.length < 30) foundTech.add(tech.trim());
      }
    }
    this.state.techStack = Array.from(foundTech);

    // Extract architecture mentions
    const archPatterns = [
      /architecture[:\s]+([^\n]+)/i,
      /(?:microservices|monolith|serverless|MVC|MVVM|layered|hexagonal)[^\n]*/gi
    ];
    for (const pattern of archPatterns) {
      const match = assistantMessage.match(pattern);
      if (match && !this.state.architecture) {
        this.state.architecture = match[0].substring(0, 300);
        break;
      }
    }

    // Extract project name if not set
    if (!this.state.name) {
      const nameMatch = assistantMessage.match(/project(?:\s+name)?[:\s]+["']?([A-Z][a-zA-Z0-9\s-]+)["']?/i);
      if (nameMatch) this.state.name = nameMatch[1].trim().substring(0, 50);
    }

    this.saveState();
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}
