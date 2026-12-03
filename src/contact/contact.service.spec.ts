import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { ContactService } from './contact.service.js';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const inbox = { page: 1, pageSize: 10, archived: false };

describe('ContactService', () => {
  let service: ContactService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactService,
        { provide: PrismaService, useValue: new FakePrismaService() },
      ],
    }).compile();

    service = module.get<ContactService>(ContactService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('keeps a new message in the inbox', async () => {
    await service.create({
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      message: 'Quero conversar sobre uma vaga.',
    });

    expect((await service.findAll(inbox)).total).toBe(1);
  });

  it('moves an archived message out of the inbox', async () => {
    const message = await service.create({
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      message: 'Quero conversar sobre uma vaga.',
    });

    await service.archive(message.id);

    expect((await service.findAll(inbox)).total).toBe(0);
    expect((await service.findAll({ ...inbox, archived: true })).total).toBe(1);
  });

  it('throws NotFoundException for an unknown id', async () => {
    await expect(service.archive(UNKNOWN_ID)).rejects.toThrow(
      NotFoundException,
    );
  });
});
