import { AiError } from '@nestjs/ai';
import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import type { Env } from '../config/env.js';
import {
  PROJECT_CHANGED,
  ProjectChangedEvent,
} from '../projects/project-changed.event.js';
import { ProjectIndexer } from './project-indexer.service.js';

// Runs after the owner already got the answer: saving a project never waits for the model.
@Injectable()
export class ProjectIndexListener implements OnModuleDestroy {
  private readonly logger = new Logger(ProjectIndexListener.name);
  private readonly running = new Set<Promise<void>>();

  constructor(
    private readonly indexer: ProjectIndexer,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @OnEvent(PROJECT_CHANGED, { async: true })
  handle(event: ProjectChangedEvent): Promise<void> {
    const work = this.index(event.id);
    this.running.add(work);
    const done = () => this.running.delete(work);
    // The caller (the event emitter) sees the error; this line only keeps the count.
    work.then(done, done);
    return work;
  }

  // When the app stops, the indexing that already started finishes before the database closes.
  async onModuleDestroy(): Promise<void> {
    await Promise.allSettled(this.running);
  }

  private async index(id: string): Promise<void> {
    if (this.config.get('AI_MODEL', { infer: true }) === 'off') {
      this.logger.log(`AI is off: project ${id} not indexed`);
      return;
    }
    try {
      await this.indexer.index(id);
    } catch (error) {
      if (error instanceof AiError) {
        // RN09: the project is saved anyway; POST /projects/reindex fixes it later.
        this.logger.warn(`Project ${id} not indexed: ${error.message}`);
        return;
      }
      throw error;
    }
  }
}
