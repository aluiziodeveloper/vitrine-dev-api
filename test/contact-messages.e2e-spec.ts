import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { errorResponseSchema } from './../src/common/error-response.schemas.js';
import { contactMessageSchema } from './../src/contact/contact-message.schemas.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { type OwnerRequests, signInAsOwner } from './owner.js';
import { createE2eApp } from './e2e-app.js';

// The background work gets 5 s: the default 1 s can run out on a slow CI.
const WAIT = { timeout: 5000 };

const message = {
  name: 'Ana Souza',
  email: 'ana@exemplo.com',
  message: 'Vi o seu portfólio e quero conversar sobre uma vaga.',
};

describe('Contact messages (e2e)', () => {
  let app: INestApplication<App>;
  let owner: OwnerRequests;

  beforeEach(async () => {
    app = await createE2eApp();
    owner = await signInAsOwner(app);

    await app.get(PrismaService).contactMessage.deleteMany();
  });

  afterEach(async () => {
    await app.close();
  });

  it('receives a message', async () => {
    const response = await request(app.getHttpServer())
      .post('/contact-messages')
      .send(message)
      .expect(201);

    expect(response.body).toMatchObject({ ...message, archivedAt: null });
    expect(response.headers.location).toBe(
      `/contact-messages/${response.body.id}`,
    );
  });

  it('answers what the document describes', async () => {
    const response = await request(app.getHttpServer())
      .post('/contact-messages')
      .send(message)
      .expect(201);

    expect(() => contactMessageSchema.parse(response.body)).not.toThrow();
  });

  it('blocks the sixth message within a minute (rnf03)', async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      await request(app.getHttpServer())
        .post('/contact-messages')
        .send(message)
        .expect(201);
    }

    const response = await request(app.getHttpServer())
      .post('/contact-messages')
      .send(message)
      .expect(429);

    expect(response.headers['retry-after']).toMatch(/^\d+$/);
  });

  it('rejects an invalid e-mail and a short text', async () => {
    const response = await request(app.getHttpServer())
      .post('/contact-messages')
      .send({ ...message, email: 'ana@', message: 'Oi!' })
      .expect(400);

    expect(response.body.details).toEqual([
      'email: Invalid email address',
      'message: Too small: expected string to have >=10 characters',
    ]);
  });

  it('moves an archived message out of the inbox', async () => {
    const created = await request(app.getHttpServer())
      .post('/contact-messages')
      .send(message)
      .expect(201);

    await owner
      .post(`/contact-messages/${created.body.id}/archive`)
      .expect(200);

    const inbox = await owner.get('/contact-messages').expect(200);
    const archived = await owner
      .get('/contact-messages?archived=true')
      .expect(200);

    expect(inbox.body.total).toBe(0);
    expect(archived.body.items[0].id).toBe(created.body.id);
  });

  it('responds 404 for an unknown message, to read or to archive', async () => {
    const unknown = '/contact-messages/00000000-0000-4000-8000-000000000000';

    const read = await owner.get(unknown).expect(404);
    const archived = await owner.post(`${unknown}/archive`).expect(404);

    errorResponseSchema.parse(read.body);
    errorResponseSchema.parse(archived.body);
  });

  it('answers the visitor before the triage', async () => {
    const response = await request(app.getHttpServer())
      .post('/contact-messages')
      .send(message)
      .expect(201);

    expect(response.body).toMatchObject({ category: null, aiSummary: null });
  });

  it('classifies the message in the background', async () => {
    const created = await request(app.getHttpServer())
      .post('/contact-messages')
      .send(message)
      .expect(201);

    // The triage finishes after the answer: wait for it.
    await vi.waitFor(async () => {
      const saved = await owner.get(`/contact-messages/${created.body.id}`);
      expect(saved.body).toMatchObject({
        category: 'question',
        aiSummary: 'Pergunta sobre um projeto do portfólio.',
      });
    }, WAIT);
  });

  it('filters the inbox by category', async () => {
    await request(app.getHttpServer())
      .post('/contact-messages')
      .send(message)
      .expect(201);

    await vi.waitFor(async () => {
      const questions = await owner.get('/contact-messages?category=question');
      expect(questions.body.total).toBe(1);
    }, WAIT);
    const unclassified = await owner
      .get('/contact-messages?category=unclassified')
      .expect(200);

    expect(unclassified.body.total).toBe(0);
  });

  it('rejects a category that does not exist', async () => {
    await owner.get('/contact-messages?category=job').expect(400);
  });
});
