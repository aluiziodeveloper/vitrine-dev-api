import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { portfolioAnswerSchema } from './../src/assistant/assistant.schemas.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { signInAsOwner } from './owner.js';
import { createE2eApp } from './e2e-app.js';

// With AI_MODEL=fake, the assistant always says it knows and cites "api-de-tarefas"
// (src/ai/fake-answers.ts). The code decides if that citation is worth anything.
describe('Portfolio assistant (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  function ask(question: string) {
    return request(app.getHttpServer())
      .post('/portfolio/questions')
      .send({ question });
  }

  beforeEach(async () => {
    app = await createE2eApp();
    prisma = app.get(PrismaService);
    await prisma.project.deleteMany();
    await prisma.technology.deleteMany();
    await prisma.project.createMany({
      data: [
        {
          slug: 'api-de-tarefas',
          title: 'API de Tarefas',
          summary: 'Uma API REST de lista de tarefas, com testes.',
          published: true,
        },
        {
          slug: 'bot-de-clima',
          title: 'Bot de Previsão do Tempo',
          summary: 'Bot de Telegram que responde a previsão do tempo.',
          published: true,
        },
      ],
    });
    const owner = await signInAsOwner(app);
    await owner.post('/projects/reindex').expect(200, { indexed: 2 });
  });

  afterEach(async () => {
    await app.close();
  });

  it('answers with the projects it used (RN13)', async () => {
    const response = await ask('Você já fez alguma API com testes?').expect(
      200,
    );

    expect(portfolioAnswerSchema.parse(response.body)).toEqual({
      answerable: true,
      answer: 'Sim: a API de Tarefas é uma API REST com testes.',
      citations: [{ slug: 'api-de-tarefas', title: 'API de Tarefas' }],
    });
  });

  it('refuses when the cited project is not published (RN13)', async () => {
    await prisma.project.update({
      where: { slug: 'api-de-tarefas' },
      data: { published: false },
    });

    const response = await ask('Você já fez alguma API com testes?').expect(
      200,
    );

    expect(response.body).toEqual({
      answerable: false,
      answer: 'Não encontrei isso no portfólio.',
      citations: [],
    });
  });

  it('refuses when nothing is published', async () => {
    await prisma.project.updateMany({ data: { published: false } });

    const response = await ask('Você já fez alguma API?').expect(200);

    expect(response.body.answerable).toBe(false);
  });

  it('rejects a question that is too short', async () => {
    const response = await ask('Oi').expect(400);

    expect(response.body.details).toEqual([
      'question: Too small: expected string to have >=3 characters',
    ]);
  });

  it('accepts 5 questions a minute from the same visitor', async () => {
    for (let i = 0; i < 5; i++) {
      await ask('Você já fez alguma API?').expect(200);
    }

    await ask('Você já fez alguma API?').expect(429);
  });
});
