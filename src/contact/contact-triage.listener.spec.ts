import { AiModule } from '@nestjs/ai';
import { type FakeAnswer, FakeModel } from '@nestjs/ai/testing';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { ContactMessageCreatedEvent } from './contact-message-created.event.js';
import { ContactTriageListener } from './contact-triage.listener.js';
import { ContactTriageService } from './contact-triage.service.js';

describe('ContactTriageListener', () => {
  let listener: ContactTriageListener;
  let prisma: FakePrismaService;
  let answer: FakeAnswer;
  let event: ContactMessageCreatedEvent;

  beforeEach(async () => {
    answer = {
      object: { category: 'proposal', summary: 'Conversa sobre uma vaga.' },
    };
    prisma = new FakePrismaService();
    const message = await prisma.contactMessage.create({
      data: {
        name: 'Ana Souza',
        email: 'ana@exemplo.com',
        message: 'Quero conversar sobre uma vaga.',
      },
    });
    event = new ContactMessageCreatedEvent(message.id, message.message);

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        AiModule.forRoot({
          models: { default: new FakeModel(() => answer) },
          defaults: { retry: false },
        }),
      ],
      providers: [
        ContactTriageListener,
        ContactTriageService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    listener = module.get<ContactTriageListener>(ContactTriageListener);
  });

  it('saves the triage of the model with the message', async () => {
    await listener.handle(event);

    expect(prisma.contactMessages[0]).toMatchObject({
      category: 'proposal',
      aiSummary: 'Conversa sobre uma vaga.',
    });
  });

  it('keeps the message unclassified when the model fails (RN09)', async () => {
    answer = new Error('model is down');
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});

    await listener.handle(event);

    expect(prisma.contactMessages[0]).toMatchObject({
      category: null,
      aiSummary: null,
    });
  });
});
