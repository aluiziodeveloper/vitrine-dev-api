import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { errorResponseSchema } from './../src/common/error-response.schemas.js';
import { pageSchema } from './../src/common/pagination.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { projectSchema } from './../src/projects/project.schemas.js';
import { type OwnerRequests, signInAsOwner } from './owner.js';
import { createE2eApp } from './e2e-app.js';

const PUBLISHED_ID = 'dafc2486-6bc4-4734-aa49-c300dc4c38de';
const DRAFT_ID = 'b444b5fa-3370-4a0c-87e7-adef1ad71b27';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const NESTJS_ID = '01a23963-0851-7165-94c0-51bd8c34d106';
const POSTGRES_ID = '01a23963-0863-737d-84d7-52434de4d601';

describe('Projects (e2e)', () => {
  let app: INestApplication<App>;
  let owner: OwnerRequests;

  beforeEach(async () => {
    app = await createE2eApp();
    owner = await signInAsOwner(app);

    const prisma = app.get(PrismaService);
    await prisma.project.deleteMany();
    await prisma.technology.deleteMany();
    await prisma.technology.createMany({
      data: [
        { id: NESTJS_ID, name: 'NestJS' },
        { id: POSTGRES_ID, name: 'PostgreSQL' },
      ],
    });
    await prisma.project.createMany({
      data: [
        {
          id: PUBLISHED_ID,
          slug: 'api-de-tarefas',
          title: 'API de Tarefas',
          summary: 'Uma API REST de lista de tarefas, com testes.',
          published: true,
        },
        { id: DRAFT_ID, slug: 'vitrine-dev', title: 'Vitrine Dev' },
      ],
    });
    await prisma.project.update({
      where: { id: PUBLISHED_ID },
      data: { technologies: { connect: { id: NESTJS_ID } } },
    });
  });

  afterEach(async () => {
    await app.close();
  });

  describe('GET /projects', () => {
    it('lists the projects', async () => {
      const response = await owner.get('/projects').expect(200);

      expect(response.body).toHaveLength(2);
    });

    it('filters by the published flag', async () => {
      const response = await owner.get('/projects?published=false').expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].id).toBe(DRAFT_ID);
    });

    it('rejects a flag that is not a boolean', async () => {
      await owner.get('/projects?published=sim').expect(400);
    });
  });

  describe('POST /projects', () => {
    it('creates a project', async () => {
      const response = await owner
        .post('/projects')
        .send({ title: '  Blog Pessoal  ' })
        .expect(201);

      expect(response.body).toMatchObject({
        slug: 'blog-pessoal',
        title: 'Blog Pessoal',
        summary: null,
        published: false,
      });
      expect(response.headers.location).toBe(`/projects/${response.body.id}`);
      projectSchema.parse(response.body);
    });

    it('gives a repeated title the next free slug', async () => {
      await owner.post('/projects').send({ title: 'Blog Pessoal' }).expect(201);
      const second = await owner
        .post('/projects')
        .send({ title: 'Blog pessoal' })
        .expect(201);

      expect(second.body.slug).toBe('blog-pessoal-2');
    });

    it('rejects a project without a title', async () => {
      const response = await owner
        .post('/projects')
        .send({ summary: 'Falta o título.' })
        .expect(400);

      expect(response.body.details).toEqual([
        'title: Invalid input: expected string, received undefined',
      ]);
    });

    it('rejects unknown fields', async () => {
      await owner
        .post('/projects')
        .send({ title: 'Portfólio', published: true })
        .expect(400);
    });
  });

  describe('POST /projects/drafts', () => {
    const notes =
      'api de tarefas com nestjs e postgres. falta o filtro por data.';

    it('answers a draft written by the model', async () => {
      const response = await owner
        .post('/projects/drafts')
        .send({ notes })
        .expect(200);

      expect(response.body).toEqual({
        title: 'API de Tarefas',
        summary: expect.any(String),
        description: expect.any(String),
        technologies: ['NestJS', 'PostgreSQL'],
      });
    });

    it('saves nothing (RN08)', async () => {
      const prisma = app.get(PrismaService);
      const before = await prisma.project.count();

      await owner.post('/projects/drafts').send({ notes }).expect(200);

      expect(await prisma.project.count()).toBe(before);
    });

    it('rejects notes that are too short', async () => {
      await owner.post('/projects/drafts').send({ notes: 'api' }).expect(400);
    });

    it('is only for the owner', async () => {
      await request(app.getHttpServer())
        .post('/projects/drafts')
        .send({ notes })
        .expect(401);
    });
  });

  it('saves the description the owner approved', async () => {
    const response = await owner
      .post('/projects')
      .send({ title: 'Blog Pessoal', description: 'Um blog feito com NestJS.' })
      .expect(201);

    expect(response.body.description).toBe('Um blog feito com NestJS.');
  });

  describe('GET /projects/:id', () => {
    it('rejects an id that is not a UUID', async () => {
      const response = await owner
        .get('/projects/nao-existe')
        .set('X-Request-Id', 'pedido-123')
        .expect(400);

      expect(response.body).toEqual({
        statusCode: 400,
        error: 'Bad Request',
        message: 'Validation failed (uuid is expected)',
        path: '/projects/nao-existe',
        requestId: 'pedido-123',
      });
      // The id the client sent is in the body: the contract has to accept it.
      errorResponseSchema.parse(response.body);
    });

    it('answers the project, as the document describes', async () => {
      const response = await owner.get(`/projects/${PUBLISHED_ID}`).expect(200);

      expect(projectSchema.parse(response.body).slug).toBe('api-de-tarefas');
    });

    it('responds 404 for an unknown project', async () => {
      const response = await owner.get(`/projects/${UNKNOWN_ID}`).expect(404);

      errorResponseSchema.parse(response.body);
    });
  });

  describe('DELETE /projects/:id', () => {
    it('removes the project, and then it is gone', async () => {
      await owner.delete(`/projects/${DRAFT_ID}`).expect(204);

      await owner.get(`/projects/${DRAFT_ID}`).expect(404);
    });

    it('responds 404 for an unknown project', async () => {
      await owner.delete(`/projects/${UNKNOWN_ID}`).expect(404);
    });
  });

  describe('PATCH /projects/:id', () => {
    it('clears the summary with null', async () => {
      const response = await owner
        .patch(`/projects/${DRAFT_ID}`)
        .send({ summary: null })
        .expect(200);

      expect(response.body.summary).toBeNull();
    });

    it('rejects a change to the id', async () => {
      await owner
        .patch(`/projects/${DRAFT_ID}`)
        .send({ id: 'meu-id' })
        .expect(400);
    });
  });

  describe('PUT /projects/:id/technologies', () => {
    it('replaces the technologies of the project', async () => {
      await owner
        .put(`/projects/${DRAFT_ID}/technologies`)
        .send({ technologyIds: [POSTGRES_ID, NESTJS_ID] })
        .expect(200);

      const response = await owner.get(`/projects/${DRAFT_ID}`).expect(200);

      expect(
        response.body.technologies.map((t: { name: string }) => t.name),
      ).toEqual(['NestJS', 'PostgreSQL']);
    });

    it('responds 400 for an unknown technology', async () => {
      const response = await owner
        .put(`/projects/${DRAFT_ID}/technologies`)
        .send({ technologyIds: [UNKNOWN_ID] })
        .expect(400);

      expect(response.body.message).toBe(`Unknown technologies: ${UNKNOWN_ID}`);
    });
  });

  describe('POST /projects/:id/publish', () => {
    it('responds 422 when the project is incomplete', async () => {
      const response = await owner
        .post(`/projects/${DRAFT_ID}/publish`)
        .expect(422);

      expect(response.body.message).toBe(
        'Project cannot be published without: summary, technologies',
      );
    });

    it('publishes a complete project', async () => {
      await owner
        .patch(`/projects/${DRAFT_ID}`)
        .send({ summary: 'A API do meu portfólio.' })
        .expect(200);
      await owner
        .put(`/projects/${DRAFT_ID}/technologies`)
        .send({ technologyIds: [NESTJS_ID] })
        .expect(200);

      const response = await owner
        .post(`/projects/${DRAFT_ID}/publish`)
        .expect(200);

      expect(response.body.published).toBe(true);
    });
  });

  describe('GET /portfolio/projects', () => {
    it('lists only the published projects, in pages', async () => {
      const response = await request(app.getHttpServer())
        .get('/portfolio/projects')
        .expect(200);

      expect(response.body).toMatchObject({ page: 1, pageSize: 10, total: 1 });
      expect(response.body.items[0].id).toBe(PUBLISHED_ID);
    });

    it('filters by technology, ignoring case', async () => {
      const nest = await request(app.getHttpServer())
        .get('/portfolio/projects?technology=nestjs')
        .expect(200);
      const postgres = await request(app.getHttpServer())
        .get('/portfolio/projects?technology=postgresql')
        .expect(200);

      expect(nest.body.total).toBe(1);
      expect(postgres.body.total).toBe(0);
    });

    it('answers what the document describes', async () => {
      const response = await request(app.getHttpServer())
        .get('/portfolio/projects')
        .expect(200);

      expect(() =>
        pageSchema(projectSchema).parse(response.body),
      ).not.toThrow();
    });

    it('rejects more than 50 items per page', async () => {
      await request(app.getHttpServer())
        .get('/portfolio/projects?pageSize=51')
        .expect(400);
    });
  });

  describe('GET /portfolio/projects/:slug', () => {
    it('shows a published project', async () => {
      const response = await request(app.getHttpServer())
        .get('/portfolio/projects/api-de-tarefas')
        .expect(200);

      expect(response.body.id).toBe(PUBLISHED_ID);
    });

    it('responds 404 for a draft', async () => {
      await request(app.getHttpServer())
        .get('/portfolio/projects/vitrine-dev')
        .expect(404);
    });
  });

  describe('POST /projects/:id/feature', () => {
    it('puts the featured project first in the portfolio', async () => {
      const prisma = app.get(PrismaService);
      await prisma.project.update({
        where: { id: DRAFT_ID },
        data: { published: true },
      });
      const before = await request(app.getHttpServer())
        .get('/portfolio/projects')
        .expect(200);
      expect(before.body.items[0].id).toBe(DRAFT_ID);

      await owner.post(`/projects/${PUBLISHED_ID}/feature`).expect(200);

      const response = await request(app.getHttpServer())
        .get('/portfolio/projects')
        .expect(200);

      expect(response.body.items[0].id).toBe(PUBLISHED_ID);
      expect(response.body.items[0].featuredAt).not.toBeNull();
    });

    it('responds 422 for a draft', async () => {
      await owner.post(`/projects/${DRAFT_ID}/feature`).expect(422);
    });
  });

  describe('POST /projects/:id/unfeature', () => {
    it('takes the project out of the highlight, and keeps it published', async () => {
      await owner.post(`/projects/${PUBLISHED_ID}/feature`).expect(200);

      const response = await owner
        .post(`/projects/${PUBLISHED_ID}/unfeature`)
        .expect(200);

      expect(response.body).toMatchObject({
        featuredAt: null,
        published: true,
      });
    });
  });
});
