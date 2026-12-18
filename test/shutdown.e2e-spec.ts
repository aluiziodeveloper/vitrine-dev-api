import { setTimeout as delay } from 'node:timers/promises';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { ContactTriageService } from './../src/contact/contact-triage.service.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { createE2eApp } from './e2e-app.js';

// A deploy stops the app with work under way: what started has to finish.
describe('Shutdown (e2e)', () => {
  let app: INestApplication<App>;
  let closed: boolean;

  beforeEach(async () => {
    app = await createE2eApp();
    closed = false;
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    if (!closed) {
      await app.close();
    }
  });

  async function close() {
    closed = true;
    await app.close();
  }

  it('answers a request that was under way when the app closed', async () => {
    const prisma = app.get(PrismaService);
    const findMany = prisma.project.findMany.bind(prisma.project);
    // The listing reaches the database only after the app started to close.
    vi.spyOn(prisma.project, 'findMany').mockImplementationOnce((async (
      args: Parameters<typeof findMany>[0],
    ) => {
      await delay(300);
      return findMany(args);
    }) as typeof findMany);

    const response = request(app.getHttpServer())
      .get('/portfolio/projects')
      .then((r) => r);
    await delay(100);
    await close();

    expect((await response).status).toBe(200);
  });

  it('saves a triage that was under way when the app closed', async () => {
    vi.spyOn(app.get(ContactTriageService), 'classify').mockImplementation(
      async () => {
        await delay(300);
        return { category: 'question', summary: 'Pergunta sobre o portfólio.' };
      },
    );
    const sent = await request(app.getHttpServer())
      .post('/contact-messages')
      .send({
        name: 'Ana Souza',
        email: 'ana@exemplo.com',
        message: 'Vi o seu portfólio e tenho uma dúvida sobre um projeto.',
      })
      .expect(201);

    await close();

    // A new app reads what the first one left in the database.
    app = await createE2eApp();
    closed = false;
    const saved = await app
      .get(PrismaService)
      .contactMessage.findUniqueOrThrow({ where: { id: sent.body.id } });
    expect(saved.category).toBe('question');
  });
});
