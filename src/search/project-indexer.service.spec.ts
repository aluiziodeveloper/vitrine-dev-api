import { AiModule } from '@nestjs/ai';
import { FakeEmbeddingModel } from '@nestjs/ai/testing';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { DOCUMENT_PREFIX, EmbeddingsService } from './embeddings.service.js';
import { ProjectIndexer } from './project-indexer.service.js';

const PUBLISHED_ID = 'dafc2486-6bc4-4734-aa49-c300dc4c38de';
const DRAFT_ID = 'b444b5fa-3370-4a0c-87e7-adef1ad71b27';
const NESTJS_ID = '01a23963-0851-7165-94c0-51bd8c34d106';

describe('ProjectIndexer', () => {
  let indexer: ProjectIndexer;
  let prisma: FakePrismaService;
  let model: FakeEmbeddingModel;

  beforeEach(async () => {
    prisma = new FakePrismaService();
    const createdAt = new Date('2026-01-01T00:00:00Z');
    const project = {
      summary: null,
      description: null,
      featuredAt: null,
      createdAt,
      updatedAt: createdAt,
    };
    prisma.projects = [
      {
        ...project,
        id: PUBLISHED_ID,
        slug: 'api-de-tarefas',
        title: 'API de Tarefas',
        published: true,
      },
      {
        ...project,
        id: DRAFT_ID,
        slug: 'vitrine-dev',
        title: 'Vitrine Dev',
        published: false,
      },
    ];
    prisma.technologies = [{ id: NESTJS_ID, name: 'NestJS', createdAt }];
    prisma.links = [{ projectId: PUBLISHED_ID, technologyId: NESTJS_ID }];

    model = new FakeEmbeddingModel((call) => ({
      embeddings: call.values.map(() => [0.5, -1]),
    }));
    const module = await Test.createTestingModule({
      imports: [
        AiModule.forRoot({
          embeddingModels: { default: model },
          embeddingDefaults: { retry: false },
        }),
      ],
      providers: [
        ProjectIndexer,
        EmbeddingsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    indexer = module.get(ProjectIndexer);
  });

  it('saves the vector of a published project, with SQL', async () => {
    await indexer.index(PUBLISHED_ID);

    expect(model.lastCall?.values).toEqual([
      `${DOCUMENT_PREFIX}API de Tarefas. Tecnologias: NestJS.`,
    ]);
    expect(prisma.rawQueries).toEqual([
      {
        sql: expect.stringContaining('SET embedding = ?::vector'),
        values: ['[0.5,-1]', PUBLISHED_ID],
      },
    ]);
  });

  it('erases the vector of a project that is not published', async () => {
    await indexer.index(DRAFT_ID);

    expect(model.calls).toHaveLength(0);
    expect(prisma.rawQueries).toEqual([
      {
        sql: expect.stringContaining('SET embedding = NULL'),
        values: [DRAFT_ID],
      },
    ]);
  });

  it('does nothing for a project that no longer exists', async () => {
    await indexer.index('00000000-0000-4000-8000-000000000000');

    expect(prisma.rawQueries).toEqual([]);
  });

  it('reindexes every published project and erases the others', async () => {
    const indexed = await indexer.reindexPublished();

    expect(indexed).toBe(1);
    expect(prisma.rawQueries.map((query) => query.values)).toEqual([
      ['[0.5,-1]', PUBLISHED_ID],
      [],
    ]);
    expect(prisma.rawQueries[1].sql).toContain('WHERE NOT published');
  });

  it('does not call the model when nothing is published', async () => {
    prisma.projects[0].published = false;

    expect(await indexer.reindexPublished()).toBe(0);
    expect(model.calls).toHaveLength(0);
  });
});
