import { SDLCDefinition, SDLCPhase, SDLCState, SDLCType } from './types';

const PHASES: SDLCPhase[] = [
  {
    id: 'product-backlog',
    name: 'Product Backlog Refinement',
    description: 'Create and refine the product backlog with user stories and acceptance criteria',
    objectives: [
      'Define product goals',
      'Write user stories with acceptance criteria',
      'Prioritize backlog (MoSCoW method)',
      'Estimate complexity (story points)',
      'Identify epics and features'
    ],
    deliverables: ['Product Backlog', 'Epics & Features', 'User Stories with Acceptance Criteria', 'Priority Order'],
    prompts: [
      'As a [user type], what do you want to be able to do?',
      'What are the must-have features for the first release?',
      'How would you measure success for each feature?',
      'What are the technical dependencies between features?'
    ],
    nextPhase: 'sprint-planning'
  },
  {
    id: 'sprint-planning',
    name: 'Sprint Planning',
    description: 'Select user stories for the sprint and break them into technical tasks',
    objectives: [
      'Define sprint goal',
      'Select backlog items for sprint',
      'Break user stories into tasks',
      'Assign story points',
      'Identify risks and dependencies'
    ],
    deliverables: ['Sprint Goal', 'Sprint Backlog', 'Task Board', 'Velocity Estimate'],
    prompts: [
      'What is the sprint goal for this 2-week sprint?',
      'Which user stories fit within team capacity?',
      'What technical tasks are needed for each story?',
      'What is the team velocity? (story points per sprint)'
    ],
    nextPhase: 'daily-scrum'
  },
  {
    id: 'daily-scrum',
    name: 'Daily Scrum & Development',
    description: 'Daily development cycles with continuous integration and collaboration',
    objectives: [
      'Implement user stories',
      'Run daily standups',
      'Remove impediments',
      'Maintain sprint burndown',
      'Conduct continuous integration'
    ],
    deliverables: ['Working Code Increments', 'Updated Task Board', 'Sprint Burndown Chart', 'CI/CD Pipeline'],
    prompts: [
      'What was completed yesterday?',
      'What will be worked on today?',
      'Are there any impediments or blockers?',
      'Is the sprint on track to meet the sprint goal?'
    ],
    nextPhase: 'sprint-review'
  },
  {
    id: 'sprint-review',
    name: 'Sprint Review',
    description: 'Demonstrate completed work to stakeholders and gather feedback',
    objectives: [
      'Demo completed user stories',
      'Get stakeholder feedback',
      'Review sprint goal achievement',
      'Update product backlog',
      'Plan next sprint'
    ],
    deliverables: ['Sprint Demo', 'Stakeholder Feedback', 'Updated Product Backlog', 'Velocity Report'],
    prompts: [
      'Which stories meet the definition of done?',
      'What feedback did stakeholders provide?',
      'What should be added to or removed from the backlog?',
      'What is the updated velocity?'
    ],
    nextPhase: 'retrospective'
  },
  {
    id: 'retrospective',
    name: 'Sprint Retrospective',
    description: 'Team reflection on process improvement and continuous improvement',
    objectives: [
      'Identify what went well',
      'Identify what can be improved',
      'Create action items',
      'Update team agreements',
      'Plan process improvements'
    ],
    deliverables: ['Retrospective Notes', 'Action Items', 'Updated Team Agreements', 'Process Improvements'],
    prompts: [
      'What practices should the team continue?',
      'What should the team stop doing?',
      'What should the team start doing?',
      'What are the top 3 action items for improvement?'
    ],
    nextPhase: 'sprint-planning'
  },
  {
    id: 'release',
    name: 'Product Increment Release',
    description: 'Release the potentially shippable product increment',
    objectives: [
      'Validate definition of done',
      'Prepare release package',
      'Deploy to production',
      'Update product documentation',
      'Notify stakeholders'
    ],
    deliverables: ['Release Package', 'Release Notes', 'Updated Documentation', 'Deployment Record'],
    prompts: [
      'Does the increment meet all acceptance criteria?',
      'Is all technical debt addressed?',
      'What is the release communication plan?',
      'What monitoring is in place post-release?'
    ]
  }
];

export const ScrumSDLC: SDLCDefinition = {
  type: 'scrum' as SDLCType,
  name: 'Scrum',
  description: 'Framework with defined roles (PO, SM, Dev Team), ceremonies, and artifacts for complex product development',

  phases: PHASES,

  getSystemPrompt(state: SDLCState): string {
    const phase = PHASES.find(p => p.id === state.currentPhaseId);
    return `You are an expert Scrum Master and developer assistant. You facilitate the Scrum framework:

Scrum Roles:
- Product Owner: Manages product backlog, prioritizes features
- Scrum Master: Facilitates ceremonies, removes impediments
- Development Team: Self-organizing, cross-functional

Scrum Artifacts:
- Product Backlog: Ordered list of everything needed
- Sprint Backlog: Items selected for current sprint
- Product Increment: Working software at end of sprint

Current Ceremony/Phase: ${phase?.name ?? 'Unknown'}
Sprint Status: ${state.completedPhases.includes('daily-scrum') ? 'In Sprint' : 'Pre-Sprint'}

Your role is to act as Scrum Master + lead developer:
- Write user stories in "As a... I want... So that..." format
- Estimate in Fibonacci story points (1, 2, 3, 5, 8, 13)
- Enforce Definition of Done
- Generate code in small, working increments
- Maintain a potentially shippable increment each sprint`;
  },

  getPhasePrompt(phaseId: string, projectContext: string): string {
    const phase = PHASES.find(p => p.id === phaseId);
    if (!phase) return '';
    return `## Scrum Ceremony: ${phase.name}

**Objectives:**
${phase.objectives.map(o => `- ${o}`).join('\n')}

**Scrum Artifacts/Deliverables:**
${phase.deliverables.map(d => `- ${d}`).join('\n')}

**Project Context:**
${projectContext}

Facilitate this Scrum ceremony effectively. Key questions:
${phase.prompts.map(p => `- ${p}`).join('\n')}

Remember: Scrum values transparency, inspection, and adaptation.
Generate working code that meets the Definition of Done.`;
  }
};
