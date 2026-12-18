import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { TechnologiesService } from './technologies.service.js';

const NESTJS_ID = '01a23963-0851-7165-94c0-51bd8c34d106';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

describe('TechnologiesService', () => {
  let service: TechnologiesService;

  beforeEach(async () => {
    const prisma = new FakePrismaService();
    prisma.technologies = [
      {
        id: NESTJS_ID,
        name: 'NestJS',
        createdAt: new Date('2026-01-01T00:00:00Z'),
      },
    ];

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TechnologiesService,
        EventEmitter2,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<TechnologiesService>(TechnologiesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates a technology', async () => {
      const technology = await service.create({ name: 'PostgreSQL' });

      expect(technology.name).toBe('PostgreSQL');
      expect(await service.findAll()).toHaveLength(2);
    });

    it('throws ConflictException when the name already exists', async () => {
      await expect(service.create({ name: 'NestJS' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    it('removes the technology', async () => {
      await service.remove(NESTJS_ID);

      expect(await service.findAll()).toHaveLength(0);
    });

    it('throws NotFoundException for an unknown id', async () => {
      await expect(service.remove(UNKNOWN_ID)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
