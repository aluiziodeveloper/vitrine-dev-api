import { Injectable, NotFoundException } from '@nestjs/common';
import type { Page } from '../common/pagination.js';
import type { ContactMessage, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateContactMessageDto,
  ListContactMessagesQuery,
} from './contact-message.schemas.js';

@Injectable()
export class ContactService {
  constructor(private readonly prisma: PrismaService) {}

  create(input: CreateContactMessageDto): Promise<ContactMessage> {
    return this.prisma.contactMessage.create({ data: input });
  }

  async findAll(
    query: ListContactMessagesQuery,
  ): Promise<Page<ContactMessage>> {
    const { page, pageSize, archived } = query;
    const where: Prisma.ContactMessageWhereInput = {
      archivedAt: archived ? { not: null } : null,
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
