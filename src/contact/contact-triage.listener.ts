import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CONTACT_MESSAGE_CREATED,
  ContactMessageCreatedEvent,
} from './contact-message-created.event.js';
import { ContactTriageService } from './contact-triage.service.js';

// Runs after the visitor already got the answer: the model never makes anyone wait.
@Injectable()
export class ContactTriageListener implements OnModuleDestroy {
  private readonly running = new Set<Promise<void>>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly triage: ContactTriageService,
  ) {}

  @OnEvent(CONTACT_MESSAGE_CREATED, { async: true })
  handle(event: ContactMessageCreatedEvent): Promise<void> {
    const work = this.classify(event);
    this.running.add(work);
    const done = () => this.running.delete(work);
    // The caller (the event emitter) sees the error; this line only keeps the count.
    work.then(done, done);
    return work;
  }

  // When the app stops, the triage that already started is saved before it ends,
  // as the ProjectIndexListener does with the indexing.
  async onModuleDestroy(): Promise<void> {
    await Promise.allSettled(this.running);
  }

  private async classify(event: ContactMessageCreatedEvent): Promise<void> {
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
