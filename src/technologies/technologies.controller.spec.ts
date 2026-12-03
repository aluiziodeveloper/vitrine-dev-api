import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { TechnologiesController } from './technologies.controller.js';
import { TechnologiesService } from './technologies.service.js';

describe('TechnologiesController', () => {
  let controller: TechnologiesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TechnologiesController],
      providers: [
        TechnologiesService,
        { provide: PrismaService, useValue: new FakePrismaService() },
      ],
    }).compile();

    controller = module.get<TechnologiesController>(TechnologiesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
