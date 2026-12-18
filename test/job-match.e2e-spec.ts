import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { jobMatchSchema } from './../src/job-match/job-match.schemas.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { signInAsOwner } from './owner.js';
import { createE2eApp } from './e2e-app.js';

// With AI_MODEL=fake, the model always lists NestJS, PostgreSQL and Kubernetes
// (src/ai/fake-answers.ts) and writes "ok" as the summary. The evidence and the
// fit come from the code.
describe('Job match (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  function match(description: string) {
    return request(app.getHttpServer())
      .post('/portfolio/job-match')
      .send({ description });
  }

  const job =
    'Vaga: Desenvolvedor(a) Back-end Júnior. Requisitos: NestJS, PostgreSQL e Kubernetes.';

  beforeEach(async () => {
    app = await createE2eApp();
    prisma = app.get(PrismaService);
    await prisma.project.deleteMany();
    await prisma.technology.deleteMany();
    await prisma.project.create({
      data: {
        slug: 'api-de-tarefas',
        title: 'API de Tarefas',
        summary: 'Uma API REST de lista de tarefas, com testes.',
        published: true,
        technologies: {
          create: [{ name: 'NestJS' }, { name: 'PostgreSQL' }],
        },
      },
    });
    await prisma.project.create({
      data: {
        slug: 'cluster-de-estudos',
        title: 'Cluster de Estudos',
        summary: 'Um cluster Kubernetes ainda em rascunho.',
      },
    });
    const owner = await signInAsOwner(app);
    await owner.post('/projects/reindex').expect(200, { indexed: 1 });
  });

  afterEach(async () => {
    await app.close();
  });

  it('answers the fit the code computed, with the evidence (RN14)', async () => {
    const response = await match(job).expect(200);

    expect(jobMatchSchema.parse(response.body)).toEqual({
      fit: 67,
      requirements: [
        {
          name: 'NestJS',
          projects: [{ slug: 'api-de-tarefas', title: 'API de Tarefas' }],
        },
        {
          name: 'PostgreSQL',
          projects: [{ slug: 'api-de-tarefas', title: 'API de Tarefas' }],
        },
        // The draft names Kubernetes, but it is not published (RN01).
        { name: 'Kubernetes', projects: [] },
      ],
      summary: 'ok',
    });
  });

  it('refuses a description that is too short', async () => {
    const response = await match('NestJS').expect(400);

    expect(response.body.details).toEqual([
      'description: Too small: expected string to have >=50 characters',
    ]);
  });

  it('refuses a description with more than 30 sentences, before calling the model', async () => {
    const response = await match(job + '\nok.'.repeat(30)).expect(400);

    expect(response.body.details).toEqual([
      'description: The job description has 32 sentences; the limit is 30',
    ]);
  });

  it('answers 429 after 3 jobs in the same minute', async () => {
    for (let i = 0; i < 3; i++) {
      await match(job).expect(200);
    }

    await match(job).expect(429);
  });
});
