import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { type OwnerRequests, signInAsOwner } from './owner.js';
import { createE2eApp } from './e2e-app.js';

const PUBLISHED_ID = 'dafc2486-6bc4-4734-aa49-c300dc4c38de';
const DRAFT_ID = 'b444b5fa-3370-4a0c-87e7-adef1ad71b27';
const NESTJS_ID = '01a23963-0851-7165-94c0-51bd8c34d106';
// The background work gets 5 s: the default 1 s can run out on a slow CI.
const WAIT = { timeout: 5000 };

describe('Search index (e2e)', () => {
  let app: INestApplication<App>;
  let owner: OwnerRequests;
  let prisma: PrismaService;

  // The Prisma Client does not read the vector column: SQL, as in the app.
  async function isIndexed(id: string): Promise<boolean> {
    const [row] = await prisma.$queryRaw<{ indexed: boolean }[]>`
      SELECT embedding IS NOT NULL AS indexed FROM projects WHERE id = ${id}::uuid`;
    return row.indexed;
  }

  async function vectorOf(id: string): Promise<string> {
    const [row] = await prisma.$queryRaw<{ vector: string }[]>`
      SELECT embedding::text AS vector FROM projects WHERE id = ${id}::uuid`;
    return row.vector;
  }

  beforeEach(async () => {
    app = await createE2eApp();
    owner = await signInAsOwner(app);
    prisma = app.get(PrismaService);
    await prisma.project.deleteMany();
    await prisma.technology.deleteMany();
    await prisma.technology.create({ data: { id: NESTJS_ID, name: 'NestJS' } });
    await prisma.project.createMany({
      data: [
        {
          id: PUBLISHED_ID,
          slug: 'api-de-tarefas',
          title: 'API de Tarefas',
          summary: 'Uma API REST de lista de tarefas, com testes.',
          published: true,
        },
        {
          id: DRAFT_ID,
          slug: 'vitrine-dev',
          title: 'Vitrine Dev',
          summary: 'A API do meu portfólio.',
        },
      ],
    });
    await prisma.project.update({
      where: { id: DRAFT_ID },
      data: { technologies: { connect: { id: NESTJS_ID } } },
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('indexes a project in the background when it is published', async () => {
    await owner.post(`/projects/${DRAFT_ID}/publish`).expect(200);

    await vi.waitFor(
      async () => expect(await isIndexed(DRAFT_ID)).toBe(true),
      WAIT,
    );
  });

  it('erases the vector when the project is unpublished', async () => {
    await owner.post('/projects/reindex').expect(200);
    expect(await isIndexed(PUBLISHED_ID)).toBe(true);

    await owner.post(`/projects/${PUBLISHED_ID}/unpublish`).expect(200);

    await vi.waitFor(
      async () => expect(await isIndexed(PUBLISHED_ID)).toBe(false),
      WAIT,
    );
  });

  it('indexes the projects of a technology again when it is deleted', async () => {
    await owner.post(`/projects/${DRAFT_ID}/publish`).expect(200);
    await vi.waitFor(
      async () => expect(await isIndexed(DRAFT_ID)).toBe(true),
      WAIT,
    );
    const before = await vectorOf(DRAFT_ID);

    await owner.delete(`/technologies/${NESTJS_ID}`).expect(204);

    // The text of the project lost "NestJS": its vector has to follow.
    await vi.waitFor(
      async () => expect(await vectorOf(DRAFT_ID)).not.toBe(before),
      WAIT,
    );
  });

  describe('POST /projects/reindex', () => {
    it('indexes every published project and answers how many', async () => {
      const response = await owner.post('/projects/reindex').expect(200);

      expect(response.body).toEqual({ indexed: 1 });
      expect(await isIndexed(PUBLISHED_ID)).toBe(true);
      expect(await isIndexed(DRAFT_ID)).toBe(false);
    });

    it('is only for the owner', async () => {
      await request(app.getHttpServer()).post('/projects/reindex').expect(401);
    });
  });
});
