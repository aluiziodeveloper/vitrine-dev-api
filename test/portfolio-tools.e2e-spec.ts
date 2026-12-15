import { AiTools } from '@nestjs/ai';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { type OwnerRequests, signInAsOwner } from './owner.js';
import { createE2eApp } from './e2e-app.js';

// The tools through the whole application: the global authentication guard,
// throttler guard, interceptor and filter run around agent functions too.
describe('Portfolio tools (e2e)', () => {
  let app: INestApplication<App>;
  let owner: OwnerRequests;
  let tools: AiTools;

  beforeEach(async () => {
    app = await createE2eApp();
    owner = await signInAsOwner(app);
    const prisma = app.get(PrismaService);
    await prisma.project.deleteMany();
    await prisma.technology.deleteMany();
    await prisma.project.createMany({
      data: [
        {
          slug: 'bot-de-clima',
          title: 'Bot de Previsão do Tempo',
          summary: 'Bot de Telegram que responde a previsão do tempo.',
          published: true,
        },
        {
          slug: 'vitrine-dev',
          title: 'Vitrine Dev',
          summary: 'Um rascunho sobre a previsão do tempo.',
        },
      ],
    });
    await owner.post('/projects/reindex').expect(200, { indexed: 1 });
    tools = app.get(AiTools);
  });

  afterEach(async () => {
    await app.close();
  });

  it('search-projects answers without a signed-in user, and only published projects', async () => {
    const projects = await tools.call('search-projects', {
      query: 'previsão do tempo',
    });

    expect(projects).toEqual([
      {
        slug: 'bot-de-clima',
        title: 'Bot de Previsão do Tempo',
        summary: 'Bot de Telegram que responde a previsão do tempo.',
        technologies: [],
      },
    ]);
  });

  it('get-project says there is no draft (RN01)', async () => {
    await expect(
      tools.call('get-project', { slug: 'vitrine-dev' }),
    ).resolves.toEqual({
      error: 'No published project has the slug "vitrine-dev".',
    });
  });

  it('tool calls do not use up the HTTP limit', async () => {
    for (let i = 0; i < 101; i++) {
      await tools.call('get-project', { slug: 'bot-de-clima' });
    }

    await request(app.getHttpServer()).get('/portfolio/projects').expect(200);
  });
});
