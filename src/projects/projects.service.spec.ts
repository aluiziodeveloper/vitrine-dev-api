import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProjectsService } from './projects.service.js';

const PUBLISHED_ID = 'dafc2486-6bc4-4734-aa49-c300dc4c38de';
const DRAFT_ID = 'b444b5fa-3370-4a0c-87e7-adef1ad71b27';

describe('ProjectsService', () => {
  let service: ProjectsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProjectsService],
    }).compile();

    service = module.get<ProjectsService>(ProjectsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('returns every project without a filter', () => {
      expect(service.findAll()).toHaveLength(2);
    });

    it('returns only the published projects', () => {
      const projects = service.findAll(true);

      expect(projects).toHaveLength(1);
      expect(projects[0].id).toBe(PUBLISHED_ID);
    });
  });

  describe('findOne', () => {
    it('returns the project with the given id', () => {
      expect(service.findOne(DRAFT_ID).title).toBe('Vitrine Dev');
    });

    it('throws NotFoundException for an unknown id', () => {
      expect(() => service.findOne('unknown')).toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('creates an unpublished project with a new id', () => {
      const project = service.create({ title: 'Blog Pessoal' });

      expect(project.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(project.title).toBe('Blog Pessoal');
      expect(project.summary).toBeNull();
      expect(project.published).toBe(false);
      expect(service.findAll()).toHaveLength(3);
    });

    it('generates the slug from the title', () => {
      const project = service.create({ title: 'Gestão de Orçamento' });

      expect(project.slug).toBe('gestao-de-orcamento');
    });

    it('adds a suffix when the slug is taken', () => {
      const project = service.create({ title: 'Vitrine Dev' });

      expect(project.slug).toBe('vitrine-dev-2');
    });
  });

  describe('publish', () => {
    it('marks the project as published', () => {
      service.publish(DRAFT_ID);

      expect(service.findOne(DRAFT_ID).published).toBe(true);
    });

    it('throws NotFoundException for an unknown id', () => {
      expect(() => service.publish('unknown')).toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('changes only the fields it receives', () => {
      const project = service.update(DRAFT_ID, { summary: 'Um resumo.' });

      expect(project.summary).toBe('Um resumo.');
      expect(project.title).toBe('Vitrine Dev');
    });

    it('throws NotFoundException for an unknown id', () => {
      expect(() => service.update('unknown', { title: 'X' })).toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('removes the project', () => {
      service.remove(PUBLISHED_ID);

      expect(() => service.findOne(PUBLISHED_ID)).toThrow(NotFoundException);
      expect(service.findAll()).toHaveLength(1);
    });

    it('throws NotFoundException for an unknown id', () => {
      expect(() => service.remove('unknown')).toThrow(NotFoundException);
    });
  });
});
