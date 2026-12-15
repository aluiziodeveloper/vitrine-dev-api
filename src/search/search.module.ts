import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { EmbeddingsService } from './embeddings.service.js';
import { ProjectIndexListener } from './project-index.listener.js';
import { ProjectIndexer } from './project-indexer.service.js';

@Module({
  imports: [PrismaModule],
  providers: [EmbeddingsService, ProjectIndexer, ProjectIndexListener],
  exports: [EmbeddingsService, ProjectIndexer],
})
export class SearchModule {}
