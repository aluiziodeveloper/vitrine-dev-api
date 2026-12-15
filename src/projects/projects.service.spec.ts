import {
  BadRequestException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { PROJECT_CHANGED } from './project-changed.event.js';
import { ProjectsService } from './projects.service.js';

const PUBLISHED_ID = 'dafc2486-6bc4-4734-aa49-c300dc4c38de';
const DRAFT_ID = 'b444b5fa-3370-4a0c-87e7-adef1ad71b27';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const NESTJS_ID = '01a23963-0851-7165-94c0-51bd8c34d106';
const POSTGRES_ID = '01a23963-0863-737d-84d7-52434de4d601';

describe('ProjectsService', () => {
  let service: ProjectsService;
  let prisma: FakePrismaService;
  let changed: string[];

  beforeEach(async () => {
    prisma = new FakePrismaService();
    changed = [];
    const events = new EventEmitter2();
    events.on(PROJECT_CHANGED, (event: { id: string }) =>
      changed.push(event.id),
    );
    const createdAt = new Date('2026-01-01T00:00:00Z');
    prisma.projects = [
      {
        id: PUBLISHED_ID,
        slug: 'api-de-tarefas',
        title: 'API de Tarefas',
        summary: 'Uma API REST de lista de tarefas, com testes.',
        description: null,
        published: true,
        featuredAt: null,
        createdAt,
        updatedAt: createdAt,
      },
      {
        id: DRAFT_ID,
        slug: 'vitrine-dev',
        title: 'Vitrine Dev',
        summary: null,
        description: null,
        published: false,
        featuredAt: null,
        createdAt,
        updatedAt: createdAt,
      },
    ];
    prisma.technologies = [
      { id: NESTJS_ID, name: 'NestJS', createdAt },
      { id: POSTGRES_ID, name: 'PostgreSQL', createdAt },
    ];

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectsService,
        { provide: PrismaService, useValue: prisma },
        { provide: EventEmitter2, useValue: events },
      ],
    }).compile();

    service = module.get<ProjectsService>(ProjectsService);
  });

  describe('search index (module 12)', () => {
    it('announces every change to the text or to the publication', async () => {
      const created = await service.create({ title: 'Blog Pessoal' });
      await service.update(DRAFT_ID, { summary: 'A API do meu portfólio.' });
      await service.setTechnologies(DRAFT_ID, [NESTJS_ID]);
      await service.publish(DRAFT_ID);
      await service.unpublish(PUBLISHED_ID);

      expect(changed).toEqual([
        created.id,
        DRAFT_ID,
        DRAFT_ID,
        DRAFT_ID,
        PUBLISHED_ID,
      ]);
    });

    it('does not announce a highlight, which does not change the text', async () => {
      await service.feature(PUBLISHED_ID);
      await service.unfeature(PUBLISHED_ID);

      expect(changed).toEqual([]);
    });
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('returns every project without a filter', async () => {
      expect(await service.findAll()).toHaveLength(2);
    });

    it('returns only the published projects', async () => {
      const projects = await service.findAll(true);

      expect(projects).toHaveLength(1);
      expect(projects[0].id).toBe(PUBLISHED_ID);
    });
  });

  describe('findOne', () => {
    it('returns the project with the given id', async () => {
      expect((await service.findOne(DRAFT_ID)).title).toBe('Vitrine Dev');
    });

    it('throws NotFoundException for an unknown id', async () => {
      await expect(service.findOne(UNKNOWN_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findPublished', () => {
    it('returns only the published projects', async () => {
      const page = await service.findPublished({ page: 1, pageSize: 10 });

      expect(page.items.map((project) => project.slug)).toEqual([
        'api-de-tarefas',
      ]);
      expect(page.total).toBe(1);
    });

    it('filters by technology, ignoring case', async () => {
      await service.setTechnologies(PUBLISHED_ID, [NESTJS_ID]);
      const query = { page: 1, pageSize: 10 };

      const nest = await service.findPublished({
        ...query,
        technology: 'nestjs',
      });
      const postgres = await service.findPublished({
        ...query,
        technology: 'PostgreSQL',
      });

      expect(nest.total).toBe(1);
      expect(postgres.total).toBe(0);
    });

    it('returns the requested page and the total', async () => {
      for (const title of ['Projeto A', 'Projeto B']) {
        const project = await service.create({ title, summary: 'Resumo.' });
        await service.setTechnologies(project.id, [NESTJS_ID]);
        await service.publish(project.id);
      }

      const page = await service.findPublished({ page: 2, pageSize: 2 });

      expect(page.items).toHaveLength(1);
      expect(page.total).toBe(3);
    });
  });

  describe('findPublishedBySlug', () => {
    it('returns a published project', async () => {
      const project = await service.findPublishedBySlug('api-de-tarefas');

      expect(project.id).toBe(PUBLISHED_ID);
    });

    it('throws NotFoundException for a draft', async () => {
      await expect(service.findPublishedBySlug('vitrine-dev')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('creates an unpublished project with a new id', async () => {
      const project = await service.create({ title: 'Blog Pessoal' });

      expect(project.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(project.title).toBe('Blog Pessoal');
      expect(project.summary).toBeNull();
      expect(project.published).toBe(false);
      expect(await service.findAll()).toHaveLength(3);
    });

    it('generates the slug from the title', async () => {
      const project = await service.create({ title: 'Gestão de Orçamento' });

      expect(project.slug).toBe('gestao-de-orcamento');
    });

    it('adds a suffix when the slug is taken', async () => {
      const project = await service.create({ title: 'Vitrine Dev' });

      expect(project.slug).toBe('vitrine-dev-2');
    });
  });

  describe('publish', () => {
    it('publishes a project with a summary and a technology', async () => {
      await service.update(DRAFT_ID, { summary: 'A API do meu portfólio.' });
      await service.setTechnologies(DRAFT_ID, [NESTJS_ID]);

      await service.publish(DRAFT_ID);

      expect((await service.findOne(DRAFT_ID)).published).toBe(true);
    });

    it('refuses a project without a summary', async () => {
      await service.setTechnologies(DRAFT_ID, [NESTJS_ID]);

      await expect(service.publish(DRAFT_ID)).rejects.toThrow(
        'Project cannot be published without: summary',
      );
    });

    it('refuses a project without technologies', async () => {
      await service.update(DRAFT_ID, { summary: 'A API do meu portfólio.' });

      await expect(service.publish(DRAFT_ID)).rejects.toThrow(
        UnprocessableEntityException,
      );
    });

    it('throws NotFoundException for an unknown id', async () => {
      await expect(service.publish(UNKNOWN_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('unpublish', () => {
    it('turns the project back into a draft', async () => {
      await service.unpublish(PUBLISHED_ID);

      expect((await service.findOne(PUBLISHED_ID)).published).toBe(false);
    });

    it('removes the highlight', async () => {
      await service.feature(PUBLISHED_ID);

      const project = await service.unpublish(PUBLISHED_ID);

      expect(project.featuredAt).toBeNull();
    });
  });

  describe('feature', () => {
    it('features a published project', async () => {
      const project = await service.feature(PUBLISHED_ID);

      expect(project.featuredAt).toBeInstanceOf(Date);
    });

    it('keeps the date of a project that is already featured', async () => {
      const first = await service.feature(PUBLISHED_ID);
      const second = await service.feature(PUBLISHED_ID);

      expect(second.featuredAt).toEqual(first.featuredAt);
    });

    it('refuses a draft', async () => {
      await expect(service.feature(DRAFT_ID)).rejects.toThrow(
        'Only published projects can be featured',
      );
    });

    it('swaps the oldest featured project for the fourth one', async () => {
      const featured = ['2026-01-01', '2026-02-01', '2026-03-01'];
      for (const [index, day] of featured.entries()) {
        prisma.projects.push({
          ...prisma.projects[0],
          id: `0000000${index}-0000-4000-8000-000000000000`,
          slug: `destaque-${index}`,
          featuredAt: new Date(day),
        });
      }

      await service.feature(PUBLISHED_ID);

      const stillFeatured = prisma.projects
        .filter((project) => project.featuredAt !== null)
        .map((project) => project.slug);
      expect(stillFeatured).toEqual([
        'api-de-tarefas',
        'destaque-1',
        'destaque-2',
      ]);
    });
  });

  describe('unfeature', () => {
    it('removes the highlight', async () => {
      await service.feature(PUBLISHED_ID);

      const project = await service.unfeature(PUBLISHED_ID);

      expect(project.featuredAt).toBeNull();
    });
  });

  describe('update', () => {
    it('changes only the fields it receives', async () => {
      const project = await service.update(DRAFT_ID, { summary: 'Um resumo.' });

      expect(project.summary).toBe('Um resumo.');
      expect(project.title).toBe('Vitrine Dev');
    });

    it('throws NotFoundException for an unknown id', async () => {
      await expect(service.update(UNKNOWN_ID, { title: 'X' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('setTechnologies', () => {
    it('replaces the technologies of the project', async () => {
      await service.setTechnologies(DRAFT_ID, [NESTJS_ID, POSTGRES_ID]);
      const project = await service.setTechnologies(DRAFT_ID, [POSTGRES_ID]);

      expect(project.technologies.map((t) => t.name)).toEqual(['PostgreSQL']);
    });

    it('throws BadRequestException for an unknown technology', async () => {
      await expect(
        service.setTechnologies(DRAFT_ID, [NESTJS_ID, UNKNOWN_ID]),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    it('removes the project', async () => {
      await service.remove(PUBLISHED_ID);

      await expect(service.findOne(PUBLISHED_ID)).rejects.toThrow(
        NotFoundException,
      );
      expect(await service.findAll()).toHaveLength(1);
    });

    it('throws NotFoundException for an unknown id', async () => {
      await expect(service.remove(UNKNOWN_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
