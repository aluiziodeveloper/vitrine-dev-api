import { AiModule } from '@nestjs/ai';
import { FakeModel } from '@nestjs/ai/testing';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';
import { ProjectDraftService } from './project-draft.service.js';
import { EmbeddingsService } from '../search/embeddings.service.js';
import { ProjectIndexer } from '../search/project-indexer.service.js';

describe('ProjectsController', () => {
  let controller: ProjectsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AiModule.forRoot({ models: { default: new FakeModel() } })],
      controllers: [ProjectsController],
      providers: [
        ProjectsService,
        ProjectDraftService,
        ProjectIndexer,
        EmbeddingsService,
        EventEmitter2,
        ConfigService,
        { provide: PrismaService, useValue: new FakePrismaService() },
      ],
    }).compile();

    controller = module.get<ProjectsController>(ProjectsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
