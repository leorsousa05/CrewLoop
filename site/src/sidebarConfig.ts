import type { SidebarConfig } from './types';

export const sidebarConfig: SidebarConfig = [
  {
    id: 'getting-started',
    label: 'Getting Started',
    items: [
      { id: 'getting-started/what-is-crewloop', title: 'What is CrewLoop', path: '/docs/getting-started/what-is-crewloop.md' },
      { id: 'getting-started/installation', title: 'Installation', path: '/docs/getting-started/installation.md' },
      { id: 'getting-started/first-task', title: 'First Task', path: '/docs/getting-started/first-task.md' }
    ]
  },
  {
    id: 'concepts',
    label: 'Concepts',
    items: [
      { id: 'concepts/workflow', title: 'Workflow', path: '/docs/concepts/workflow.md' },
      { id: 'concepts/specs', title: 'Specs', path: '/docs/concepts/specs.md' }
    ]
  },
  {
    id: 'skills',
    label: 'Skills',
    items: [
      { id: 'core/crewloop-plan', title: 'crewloop:plan', path: '/docs/core/crewloop-plan.md' },
      { id: 'core/crewloop-design', title: 'crewloop:design', path: '/docs/core/crewloop-design.md' },
      { id: 'core/crewloop-code', title: 'crewloop:code', path: '/docs/core/crewloop-code.md' },
      { id: 'core/crewloop-review', title: 'crewloop:review', path: '/docs/core/crewloop-review.md' },
      { id: 'core/crewloop-ship', title: 'crewloop:ship', path: '/docs/core/crewloop-ship.md' },
      { id: 'supporting/crewloop-docs', title: 'crewloop:docs', path: '/docs/supporting/crewloop-docs.md' },
      { id: 'supporting/crewloop-code-review', title: 'crewloop:code-review', path: '/docs/supporting/crewloop-code-review.md' }
    ]
  },
  {
    id: 'reference',
    label: 'Reference',
    items: [
      { id: 'tools/cli', title: 'CLI', path: '/docs/tools/cli.md' },
      { id: 'contributing/writing-a-skill', title: 'Writing a Skill', path: '/docs/contributing/writing-a-skill.md' },
      { id: 'contributing/repository-structure', title: 'Repository Structure', path: '/docs/contributing/repository-structure.md' },
      { id: 'contributing/conventions', title: 'Conventions', path: '/docs/contributing/conventions.md' },
      { id: 'contributing/publishing', title: 'Publishing', path: '/docs/contributing/publishing.md' }
    ]
  },
];
