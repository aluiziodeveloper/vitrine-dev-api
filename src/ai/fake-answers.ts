// What the fake model (AI_MODEL=fake) answers, by the name of the schema the call asks for.
export const fakeObjects: Record<string, unknown> = {
  ProjectDraft: {
    title: 'API de Tarefas',
    summary: 'Uma API de lista de tarefas com login, feita para estudar.',
    description:
      'Uma API de lista de tarefas feita com NestJS e PostgreSQL. Cada usuário entra com login e vê só as suas tarefas.',
    technologies: ['NestJS', 'PostgreSQL'],
  },
  AssistantAnswer: {
    answerable: true,
    answer: 'Sim: a API de Tarefas é uma API REST com testes.',
    citedSlugs: ['api-de-tarefas'],
  },
  JobRequirements: {
    requirements: ['NestJS', 'PostgreSQL', 'Kubernetes'],
  },
  ContactTriage: {
    category: 'question',
    summary: 'Pergunta sobre um projeto do portfólio.',
  },
};
