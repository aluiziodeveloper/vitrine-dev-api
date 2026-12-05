import { Logger, NotFoundException } from '@nestjs/common';
import { AiModule } from '@nestjs/ai';
import { type FakeAnswer, FakeModel } from '@nestjs/ai/testing';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { ContactService } from './contact.service.js';
import { ContactTriageService } from './contact-triage.service.js';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const inbox = { page: 1, pageSize: 10, archived: false };
const ana = {
  name: 'Ana Souza',
  email: 'ana@exemplo.com',
  message: 'Quero conversar sobre uma vaga.',
};

describe('ContactService', () => {
  let service: ContactService;
  let answer: FakeAnswer;

  beforeEach(async () => {
    answer = {
      object: { category: 'proposal', summary: 'Conversa sobre uma vaga.' },
    };
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        AiModule.forRoot({
          models: { default: new FakeModel(() => answer) },
          defaults: { retry: false },
        }),
      ],
      providers: [
        ContactService,
        ContactTriageService,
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

  it('saves the triage of the model with the message', async () => {
    const message = await service.create(ana);

    expect(message).toMatchObject({
      category: 'proposal',
      aiSummary: 'Conversa sobre uma vaga.',
    });
  });

  it('keeps the message unclassified when the model fails (RN09)', async () => {
    answer = new Error('model is down');
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});

    const message = await service.create(ana);

    expect(message).toMatchObject({ category: null, aiSummary: null });
  });

  it('filters the inbox by category', async () => {
    await service.create(ana);
    answer = { object: { category: 'spam', summary: 'Propaganda.' } };
    await service.create(ana);

    const page = await service.findAll({ ...inbox, category: 'spam' });

    expect(page.items.map((message) => message.category)).toEqual(['spam']);
  });

  it('throws NotFoundException for an unknown id', async () => {
    await expect(service.archive(UNKNOWN_ID)).rejects.toThrow(
      NotFoundException,
    );
  });
});
