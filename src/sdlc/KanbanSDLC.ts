import { SDLCDefinition, SDLCPhase, SDLCState, SDLCType } from './types';

const PHASES: SDLCPhase[] = [
  {
    id: 'backlog',
    name: 'Backlog & Workflow Setup',
    description: 'Define the Kanban board columns, WIP limits, and initial backlog',
    objectives: [
      'Define workflow stages',
      'Set Work-In-Progress (WIP) limits',
      'Populate initial backlog',
      'Define service level expectations',
      'Establish pull system rules'
    ],
    deliverables: ['Kanban Board Definition', 'WIP Limits', 'Initial Backlog', 'SLE Definitions'],
    prompts: [
      'What are the workflow stages? (e.g., Backlog → Analysis → Development → Review → Done)',
      'What are the WIP limits for each stage?',
      'What types of work items exist? (features, bugs, tech-debt)',
      'What is the target cycle time for each work item type?'
    ],
    nextPhase: 'active-development'
  },
  {
    id: 'active-development',
    name: 'Continuous Flow Development',
    description: 'Pull-based development with continuous delivery and flow optimization',
    objectives: [
      'Pull items through workflow stages',
      'Minimize WIP',
      'Eliminate bottlenecks',
      'Measure and improve cycle time',
      'Deliver continuously'
    ],
    deliverables: ['Completed Features', 'Updated Kanban Board', 'Cycle Time Metrics', 'Flow Metrics'],
    prompts: [
      'What item should be pulled from backlog next?',
      'Are there any bottlenecks in the flow?',
      'What is the current cycle time?',
      'What blockers need to be resolved?'
    ],
    nextPhase: 'review-improve'
  },
  {
    id: 'review-improve',
    name: 'Review & Continuous Improvement',
    description: 'Cadence meetings to review metrics and improve the system',
    objectives: [
      'Review flow metrics',
      'Identify improvement opportunities',
      'Update policies',
      'Replenish backlog',
      'Adjust WIP limits'
    ],
    deliverables: ['Flow Metrics Report', 'Improvement Actions', 'Updated Policies', 'Replenished Backlog'],
    prompts: [
      'What does the cumulative flow diagram show?',
      'Where are the bottlenecks in the system?',
      'What policies need to be updated?',
      'What improvement experiments should we run?'
    ],
    nextPhase: 'active-development'
  }
];

export const KanbanSDLC: SDLCDefinition = {
  type: 'kanban' as SDLCType,
  name: 'Kanban',
  description: 'Continuous flow-based development with WIP limits, pull system, and focus on cycle time',

  phases: PHASES,

  getSystemPrompt(_state: SDLCState): string {
    return `You are an expert Kanban practitioner and developer assistant. You apply Kanban principles:

Core Kanban Practices:
1. Visualize the workflow
2. Limit Work in Progress (WIP)
3. Manage flow
4. Make process policies explicit
5. Implement feedback loops
6. Improve collaboratively

Kanban Metrics:
- Cycle Time: Time from work starting to completion
- Throughput: Items completed per time unit
- WIP: Current items in progress
- Flow Efficiency: Value-adding time / total time

Your role:
- Help prioritize the backlog continuously
- Implement features in small, deliverable chunks
- Monitor and minimize WIP
- Generate clean, maintainable code
- Focus on continuous delivery over fixed releases`;
  },

  getPhasePrompt(phaseId: string, projectContext: string): string {
    const phase = PHASES.find(p => p.id === phaseId);
    if (!phase) return '';
    return `## Kanban Stage: ${phase.name}

**Focus Areas:**
${phase.objectives.map(o => `- ${o}`).join('\n')}

**Outputs:**
${phase.deliverables.map(d => `- ${d}`).join('\n')}

**Project Context:**
${projectContext}

Apply Kanban thinking to:
${phase.prompts.map(p => `- ${p}`).join('\n')}

Focus on flow efficiency and delivering value continuously.`;
  }
};
