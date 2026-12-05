import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { Page } from '../common/pagination.js';
import type { ContactMessage, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CONTACT_MESSAGE_CREATED,
  ContactMessageCreatedEvent,
} from './contact-message-created.event.js';
import type {
  CreateContactMessageDto,
  ListContactMessagesQuery,
} from './contact-message.schemas.js';

@Injectable()
export class ContactService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  // The triage runs in the background (ContactTriageListener).
  async create(input: CreateContactMessageDto): Promise<ContactMessage> {
    const message = await this.prisma.contactMessage.create({ data: input });
    this.events.emit(
      CONTACT_MESSAGE_CREATED,
      new ContactMessageCreatedEvent(message.id, message.message),
    );
    return message;
  }

  async findAll(
    query: ListContactMessagesQuery,
  ): Promise<Page<ContactMessage>> {
    const { page, pageSize, archived, category } = query;
    const where: Prisma.ContactMessageWhereInput = {
      archivedAt: archived ? { not: null } : null,
      ...(category && {
        category: category === 'unclassified' ? null : category,
      }),
    };
    const [items, total] = await Promise.all([
      this.prisma.contactMessage.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.contactMessage.count({ where }),
    ]);
    return { items, page, pageSize, total };
  }

  async findOne(id: string): Promise<ContactMessage> {
    const message = await this.prisma.contactMessage.findUnique({
      where: { id },
    });
    if (!message) {
      throw new NotFoundException(`Contact message ${id} not found`);
    }
    return message;
  }

  async archive(id: string): Promise<ContactMessage> {
    await this.findOne(id);
    return this.prisma.contactMessage.update({
      where: { id },
      data: { archivedAt: new Date() },
    });
  }
}
