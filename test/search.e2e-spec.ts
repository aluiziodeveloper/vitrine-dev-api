import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { searchResultSchema } from './../src/search/search.schemas.js';
import { type OwnerRequests, signInAsOwner } from './owner.js';
import { createE2eApp } from './e2e-app.js';

describe('Semantic search (e2e)', () => {
  let app: INestApplication<App>;
  let owner: OwnerRequests;

  beforeEach(async () => {
    app = await createE2eApp();
    owner = await signInAsOwner(app);
    const prisma = app.get(PrismaService);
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
        {
          slug: 'vitrine-dev',
          title: 'Vitrine Dev',
          summary: 'Uma lista de tarefas do meu portfólio.',
        },
      ],
    });
    // The fake model (AI_MODEL=fake) gives the vectors: shared words bring texts closer.
    await owner.post('/projects/reindex').expect(200, { indexed: 2 });
  });

  afterEach(async () => {
    await app.close();
  });

  it('answers the published projects, the closest first', async () => {
    const response = await request(app.getHttpServer())
      .get('/portfolio/search')
      .query({ q: 'previsão do tempo' })
      .expect(200);

    const results = searchResultSchema.array().parse(response.body);
    expect(results.map((r) => r.slug)).toEqual([
      'bot-de-clima',
      'api-de-tarefas',
    ]);
    expect(results[0].distance).toBeLessThan(results[1].distance);
  });

  it('never answers a draft, even with the same words (RN01)', async () => {
    const response = await request(app.getHttpServer())
      .get('/portfolio/search')
      .query({ q: 'lista de tarefas do meu portfólio' })
      .expect(200);

    expect(response.body.map((r: { slug: string }) => r.slug)).not.toContain(
      'vitrine-dev',
    );
  });

  it('answers at most the limit', async () => {
    const response = await request(app.getHttpServer())
      .get('/portfolio/search')
      .query({ q: 'tarefas', limit: 1 })
      .expect(200);

    expect(response.body).toEqual([
      expect.objectContaining({ slug: 'api-de-tarefas' }),
    ]);
  });

  it('rejects a search without text', async () => {
    const response = await request(app.getHttpServer())
      .get('/portfolio/search')
      .query({ q: ' ' })
      .expect(400);

    expect(response.body.details).toEqual([
      'q: Too small: expected string to have >=2 characters',
    ]);
  });

  it('accepts 10 searches a minute from the same visitor', async () => {
    for (let i = 0; i < 10; i++) {
      await request(app.getHttpServer())
        .get('/portfolio/search')
        .query({ q: 'tarefas' })
        .expect(200);
    }

    await request(app.getHttpServer())
      .get('/portfolio/search')
      .query({ q: 'tarefas' })
      .expect(429);
  });
});
