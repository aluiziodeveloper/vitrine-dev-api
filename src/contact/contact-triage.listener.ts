import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CONTACT_MESSAGE_CREATED,
  ContactMessageCreatedEvent,
} from './contact-message-created.event.js';
import { ContactTriageService } from './contact-triage.service.js';

// Runs after the visitor already got the answer: the model never makes anyone wait.
@Injectable()
export class ContactTriageListener {
  constructor(
    private readonly prisma: PrismaService,
    private readonly triage: ContactTriageService,
  ) {}

  @OnEvent(CONTACT_MESSAGE_CREATED, { async: true })
  async handle(event: ContactMessageCreatedEvent): Promise<void> {
    const triage = await this.triage.classify(event.text);
    if (!triage) {
      return;
    }
    await this.prisma.contactMessage.update({
      where: { id: event.id },
      data: { category: triage.category, aiSummary: triage.summary },
    });
  }
}
