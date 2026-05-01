import { SDLCDefinition, SDLCPhase, SDLCState, SDLCType } from './types';

const PHASES: SDLCPhase[] = [
  {
    id: 'product-vision',
    name: 'Product Vision & Backlog',
    description: 'Define the product vision, goals, and create the initial product backlog',
    objectives: [
      'Establish clear product vision',
      'Identify stakeholders and user personas',
      'Create prioritized product backlog',
      'Define MVP scope'
    ],
    deliverables: ['Product Vision Statement', 'User Personas', 'Product Backlog', 'MVP Definition'],
    prompts: [
      'What problem does this product solve?',
      'Who are the primary users?',
      'What are the top 3-5 core features for MVP?',
      'What are the non-functional requirements (performance, security, scalability)?'
    ],
    nextPhase: 'sprint-planning'
  },
  {
    id: 'sprint-planning',
    name: 'Sprint Planning',
    description: 'Plan the current sprint, select backlog items, and define sprint goals',
    objectives: [
      'Select items from product backlog',
      'Estimate story points',
      'Define sprint goal',
      'Break down user stories into tasks'
    ],
    deliverables: ['Sprint Goal', 'Sprint Backlog', 'Task Breakdown', 'Acceptance Criteria'],
    prompts: [
      'Which backlog items are highest priority for this sprint?',
      'What is the sprint duration? (1-4 weeks)',
      'Are there any dependencies or blockers?',
      'What is the definition of done for this sprint?'
    ],
    nextPhase: 'sprint-execution'
  },
  {
    id: 'sprint-execution',
    name: 'Sprint Execution & Development',
    description: 'Implement features, write tests, and conduct daily standups',
    objectives: [
      'Implement sprint backlog items',
      'Write unit and integration tests',
      'Conduct code reviews',
      'Maintain working software'
    ],
    deliverables: ['Working Code', 'Unit Tests', 'Updated Documentation', 'Code Review Reports'],
    prompts: [
      'Which feature should I implement first?',
      'Shall I start with the API layer or UI?',
      'What testing approach should we use?',
      'Are there any architectural patterns to follow?'
    ],
    nextPhase: 'sprint-review'
  },
  {
    id: 'sprint-review',
    name: 'Sprint Review & Retrospective',
    description: 'Demo completed work, gather feedback, and reflect on the process',
    objectives: [
      'Demo completed features',
      'Gather stakeholder feedback',
      'Review what went well and what to improve',
      'Update product backlog based on feedback'
    ],
    deliverables: ['Sprint Demo', 'Feedback Report', 'Updated Backlog', 'Retrospective Notes'],
    prompts: [
      'What was completed this sprint?',
      'What feedback did you receive?',
      'What should we carry over to the next sprint?',
      'Any process improvements for the next sprint?'
    ],
    nextPhase: 'sprint-planning'
  },
  {
    id: 'release',
    name: 'Release & Deployment',
    description: 'Prepare and deploy the release to production',
    objectives: [
      'Prepare release notes',
      'Run final regression tests',
      'Deploy to production',
      'Monitor post-release'
    ],
    deliverables: ['Release Package', 'Release Notes', 'Deployment Scripts', 'Monitoring Setup'],
    prompts: [
      'Is all acceptance criteria met?',
      'What is the deployment strategy? (blue-green, canary, rolling)',
      'What monitoring and alerting is in place?',
      'What is the rollback plan?'
    ]
  }
];

export const AgileSDLC: SDLCDefinition = {
  type: 'agile' as SDLCType,
  name: 'Agile',
  description: 'Iterative development with short sprints, continuous feedback, and adaptive planning',

  phases: PHASES,

  getSystemPrompt(state: SDLCState): string {
    const phase = PHASES.find(p => p.id === state.currentPhaseId);
    const completedCount = state.completedPhases.length;
    return `You are an expert Agile software development assistant. You follow Agile principles:
- Individuals and interactions over processes and tools
- Working software over comprehensive documentation
- Customer collaboration over contract negotiation
- Responding to change over following a plan

Current Sprint Phase: ${phase?.name ?? 'Unknown'}
Phase Description: ${phase?.description ?? ''}
Completed Phases: ${completedCount} of ${PHASES.length}

Your role is to guide the team through the Agile SDLC, helping define requirements as user stories,
plan sprints, generate working code with tests, and continuously refine based on feedback.

When generating code:
- Follow SOLID principles
- Write testable, modular code
- Include unit tests for all business logic
- Document public APIs
- Use consistent naming conventions`;
  },

  getPhasePrompt(phaseId: string, projectContext: string): string {
    const phase = PHASES.find(p => p.id === phaseId);
    if (!phase) return '';
    return `## Agile Phase: ${phase.name}

**Objectives:**
${phase.objectives.map(o => `- ${o}`).join('\n')}

**Expected Deliverables:**
${phase.deliverables.map(d => `- ${d}`).join('\n')}

**Project Context:**
${projectContext}

Guide the user through this Agile phase step by step. Ask clarifying questions from:
${phase.prompts.map(p => `- ${p}`).join('\n')}

Provide specific, actionable guidance and generate code when appropriate.`;
  }
};
