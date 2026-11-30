import { NotFoundException } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { validateEnv } from '../config/env.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectsService } from './projects.service.js';

const PUBLISHED_ID = 'dafc2486-6bc4-4734-aa49-c300dc4c38de';
const DRAFT_ID = 'b444b5fa-3370-4a0c-87e7-adef1ad71b27';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

describe('ProjectsService', () => {
  let module: TestingModule;
  let service: ProjectsService;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
        PrismaModule,
      ],
      providers: [ProjectsService],
    }).compile();

    service = module.get<ProjectsService>(ProjectsService);

    const prisma = module.get<PrismaService>(PrismaService);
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
    await module.close();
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
    it('marks the project as published', async () => {
      await service.publish(DRAFT_ID);

      expect((await service.findOne(DRAFT_ID)).published).toBe(true);
    });

    it('throws NotFoundException for an unknown id', async () => {
      await expect(service.publish(UNKNOWN_ID)).rejects.toThrow(
        NotFoundException,
      );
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
