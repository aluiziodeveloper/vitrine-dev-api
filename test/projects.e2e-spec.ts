import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

const PUBLISHED_ID = 'dafc2486-6bc4-4734-aa49-c300dc4c38de';
const DRAFT_ID = 'b444b5fa-3370-4a0c-87e7-adef1ad71b27';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

describe('Projects (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    const prisma = app.get(PrismaService);
    await prisma.project.deleteMany();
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
  });

  afterEach(async () => {
    await app.close();
  });

  describe('GET /projects', () => {
    it('lists the projects', async () => {
      const response = await request(app.getHttpServer())
        .get('/projects')
        .expect(200);

      expect(response.body).toHaveLength(2);
    });

    it('filters by the published flag', async () => {
      const response = await request(app.getHttpServer())
        .get('/projects?published=false')
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].id).toBe(DRAFT_ID);
    });

    it('rejects a flag that is not a boolean', async () => {
      await request(app.getHttpServer())
        .get('/projects?published=sim')
        .expect(400);
    });
  });

  describe('POST /projects', () => {
    it('creates a project', async () => {
      const response = await request(app.getHttpServer())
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
    });

    it('rejects a project without a title', async () => {
      const response = await request(app.getHttpServer())
        .post('/projects')
        .send({ summary: 'Falta o título.' })
        .expect(400);

      expect(response.body.message).toEqual([
        'title: Invalid input: expected string, received undefined',
      ]);
    });

    it('rejects unknown fields', async () => {
      await request(app.getHttpServer())
        .post('/projects')
        .send({ title: 'Portfólio', published: true })
        .expect(400);
    });
  });

  describe('GET /projects/:id', () => {
    it('rejects an id that is not a UUID', async () => {
      await request(app.getHttpServer())
        .get('/projects/nao-existe')
        .expect(400);
    });

    it('responds 404 for an unknown project', async () => {
      await request(app.getHttpServer())
        .get(`/projects/${UNKNOWN_ID}`)
        .expect(404);
    });
  });

  describe('PATCH /projects/:id', () => {
    it('clears the summary with null', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/projects/${DRAFT_ID}`)
        .send({ summary: null })
        .expect(200);

      expect(response.body.summary).toBeNull();
    });

    it('rejects a change to the id', async () => {
      await request(app.getHttpServer())
        .patch(`/projects/${DRAFT_ID}`)
        .send({ id: 'meu-id' })
        .expect(400);
    });
  });
});
