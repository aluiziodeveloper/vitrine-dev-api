import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { ContactService } from './contact.service.js';
import {
  CONTACT_MESSAGE_CREATED,
  ContactMessageCreatedEvent,
} from './contact-message-created.event.js';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const inbox = { page: 1, pageSize: 10, archived: false };
const ana = {
  name: 'Ana Souza',
  email: 'ana@exemplo.com',
  message: 'Quero conversar sobre uma vaga.',
};

describe('ContactService', () => {
  let service: ContactService;
  let prisma: FakePrismaService;
  let events: EventEmitter2;

  beforeEach(async () => {
    prisma = new FakePrismaService();
    events = new EventEmitter2();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContactService,
        { provide: PrismaService, useValue: prisma },
        { provide: EventEmitter2, useValue: events },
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

  it('announces the new message, for the triage in the background', async () => {
    const emit = vi.spyOn(events, 'emit');

    const message = await service.create(ana);

    expect(emit).toHaveBeenCalledWith(
      CONTACT_MESSAGE_CREATED,
      new ContactMessageCreatedEvent(message.id, ana.message),
    );
  });

  it('answers before the triage', async () => {
    const message = await service.create(ana);

    expect(message).toMatchObject({ category: null, aiSummary: null });
  });

  it('filters the inbox by category', async () => {
    const first = await service.create(ana);
    await service.create(ana);
    prisma.contactMessages[0].category = 'spam';

    const page = await service.findAll({ ...inbox, category: 'spam' });

    expect(page.items.map((message) => message.id)).toEqual([first.id]);
  });

  it('throws NotFoundException for an unknown id', async () => {
    await expect(service.archive(UNKNOWN_ID)).rejects.toThrow(
      NotFoundException,
    );
  });
});
