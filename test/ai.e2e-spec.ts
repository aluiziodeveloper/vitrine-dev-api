import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AiAvailableGuard } from './../src/ai/ai-available.guard.js';
import { errorResponseSchema } from './../src/common/error-response.schemas.js';
import { type OwnerRequests, signInAsOwner } from './owner.js';
import type { Env } from './../src/config/env.js';
import { createE2eApp } from './e2e-app.js';

describe('AI (e2e)', () => {
  let app: INestApplication<App>;
  let owner: OwnerRequests;

  beforeEach(async () => {
    app = await createE2eApp();
    owner = await signInAsOwner(app);
  });

  afterEach(async () => {
    await app.close();
  });

  it('reports the status of the model', async () => {
    const response = await owner.get('/ai/status').expect(200);

    expect(response.body).toEqual({
      provider: 'fake',
      model: 'fake-model',
      answer: 'ok',
      outputTokens: 10,
      ms: expect.any(Number),
    });
  });

  it('is only for the owner', async () => {
    await request(app.getHttpServer()).get('/ai/status').expect(401);
  });

  it('answers 503 on every AI route with AI_MODEL=off, before calling the model (RN09)', async () => {
    await app.close();
    // The real guard, reading AI_MODEL=off: the env is read once, at startup.
    app = await createE2eApp((builder) =>
      builder
        .overrideGuard(AiAvailableGuard)
        .useValue(
          new AiAvailableGuard(
            new ConfigService<Env, true>({ AI_MODEL: 'off' }),
          ),
        ),
    );
    owner = await signInAsOwner(app);
    const visitor = request(app.getHttpServer());
    const job = 'Vaga de back-end com NestJS, PostgreSQL e Docker. Remoto.';

    const answers = [
      await owner.get('/ai/status'),
      await owner
        .post('/projects/drafts')
        .send({ notes: 'Um bot de Telegram com a previsão do tempo.' }),
      await visitor.get('/portfolio/search?q=clima'),
      await visitor
        .post('/portfolio/questions')
        .send({ question: 'Usa filas?' }),
      await visitor.post('/portfolio/job-match').send({ description: job }),
    ];

    expect(answers.map((answer) => answer.status)).toEqual([
      503, 503, 503, 503, 503,
    ]);
    for (const answer of answers) {
      expect(errorResponseSchema.parse(answer.body).message).toBe(
        'AI is turned off on this server',
      );
    }
  });
});
