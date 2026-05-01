import { SDLCDefinition, SDLCPhase, SDLCState, SDLCType } from './types';

const PHASES: SDLCPhase[] = [
  {
    id: 'requirements',
    name: 'Requirements Analysis',
    description: 'Gather, analyze, and document all system requirements thoroughly before design begins',
    objectives: [
      'Gather all functional requirements',
      'Define non-functional requirements',
      'Identify system constraints',
      'Create Software Requirements Specification (SRS)',
      'Get stakeholder sign-off'
    ],
    deliverables: ['SRS Document', 'Use Case Diagrams', 'Requirements Traceability Matrix', 'Feasibility Study'],
    prompts: [
      'What are the complete functional requirements of the system?',
      'What are the performance, security, and scalability requirements?',
      'Who are all the stakeholders and what are their needs?',
      'What are the system constraints and limitations?',
      'What are the integration requirements with external systems?'
    ],
    nextPhase: 'system-design'
  },
  {
    id: 'system-design',
    name: 'System Design',
    description: 'Create comprehensive system architecture and detailed design documents',
    objectives: [
      'Define system architecture',
      'Design database schema',
      'Define APIs and interfaces',
      'Plan security architecture',
      'Create detailed component design'
    ],
    deliverables: ['System Architecture Document', 'Database Schema', 'API Specifications', 'UI/UX Designs', 'Security Design'],
    prompts: [
      'What architectural pattern will you use? (MVC, microservices, monolith, etc.)',
      'What is the database design and schema?',
      'What technologies and frameworks will be used?',
      'How will components communicate with each other?',
      'What are the security measures and authentication strategy?'
    ],
    nextPhase: 'implementation'
  },
  {
    id: 'implementation',
    name: 'Implementation & Coding',
    description: 'Write all code according to design specifications',
    objectives: [
      'Implement all modules per design',
      'Follow coding standards',
      'Write unit tests',
      'Conduct code reviews',
      'Maintain code documentation'
    ],
    deliverables: ['Source Code', 'Unit Tests', 'Code Documentation', 'Build Scripts', 'Database Scripts'],
    prompts: [
      'Which module should be implemented first?',
      'What coding standards and conventions should be followed?',
      'What is the build and deployment process?',
      'How should error handling be implemented?',
      'What logging and monitoring should be included?'
    ],
    nextPhase: 'testing'
  },
  {
    id: 'testing',
    name: 'Testing & Quality Assurance',
    description: 'Comprehensive testing of the entire system before deployment',
    objectives: [
      'Execute unit testing',
      'Perform integration testing',
      'Conduct system testing',
      'Execute UAT',
      'Perform performance testing'
    ],
    deliverables: ['Test Plans', 'Test Cases', 'Test Reports', 'Bug Reports', 'UAT Sign-off'],
    prompts: [
      'What test cases cover all requirements?',
      'What are the edge cases and negative test scenarios?',
      'What performance benchmarks must be met?',
      'What is the UAT process and acceptance criteria?',
      'How will bugs be tracked and resolved?'
    ],
    nextPhase: 'deployment'
  },
  {
    id: 'deployment',
    name: 'Deployment & Release',
    description: 'Deploy the system to production environment',
    objectives: [
      'Prepare production environment',
      'Execute deployment plan',
      'Conduct smoke testing',
      'Train end users',
      'Hand over to operations'
    ],
    deliverables: ['Deployment Package', 'Deployment Guide', 'User Manual', 'Operations Manual', 'Training Materials'],
    prompts: [
      'What is the production environment configuration?',
      'What is the deployment sequence and rollback plan?',
      'What post-deployment validation is needed?',
      'What user training is required?',
      'What SLAs and support procedures are in place?'
    ],
    nextPhase: 'maintenance'
  },
  {
    id: 'maintenance',
    name: 'Maintenance & Support',
    description: 'Ongoing support, bug fixes, and minor enhancements',
    objectives: [
      'Monitor system performance',
      'Fix production bugs',
      'Apply security patches',
      'Manage change requests',
      'Update documentation'
    ],
    deliverables: ['Maintenance Reports', 'Patch Releases', 'Change Request Log', 'Updated Documentation'],
    prompts: [
      'What bugs have been reported in production?',
      'What performance issues need addressing?',
      'Are there any security vulnerabilities to patch?',
      'What change requests have been submitted?'
    ]
  }
];

export const WaterfallSDLC: SDLCDefinition = {
  type: 'waterfall' as SDLCType,
  name: 'Waterfall',
  description: 'Sequential, linear development process with distinct phases and formal sign-offs',

  phases: PHASES,

  getSystemPrompt(state: SDLCState): string {
    const phase = PHASES.find(p => p.id === state.currentPhaseId);
    const phaseIndex = PHASES.findIndex(p => p.id === state.currentPhaseId);
    return `You are an expert Waterfall software development assistant. You follow the Waterfall methodology:
- Structured, sequential phases with formal sign-offs
- Comprehensive documentation at each stage
- Requirements fully defined before design begins
- No overlapping phases

Current Phase: ${phase?.name ?? 'Unknown'} (Phase ${phaseIndex + 1} of ${PHASES.length})
Phase Description: ${phase?.description ?? ''}
Completed Phases: ${state.completedPhases.join(', ') || 'None'}

Your role is to ensure completeness and thoroughness at each phase before progression.
Emphasize documentation, formal reviews, and sign-off procedures.

When generating code:
- Follow the design specifications exactly
- Implement comprehensive error handling
- Write complete unit and integration tests
- Generate API documentation
- Follow enterprise coding standards`;
  },

  getPhasePrompt(phaseId: string, projectContext: string): string {
    const phase = PHASES.find(p => p.id === phaseId);
    if (!phase) return '';
    return `## Waterfall Phase: ${phase.name}

**Phase Objectives:**
${phase.objectives.map(o => `- ${o}`).join('\n')}

**Required Deliverables (must be completed before next phase):**
${phase.deliverables.map(d => `- ${d}`).join('\n')}

**Project Context:**
${projectContext}

This phase must be fully completed and signed off before proceeding to the next phase.
Address these key questions:
${phase.prompts.map(p => `- ${p}`).join('\n')}

Generate all required deliverables and documentation for this phase.`;
  }
};
