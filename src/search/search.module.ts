import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { EmbeddingsService } from './embeddings.service.js';
import { PortfolioTools } from './portfolio-tools.js';
import { ProjectIndexListener } from './project-index.listener.js';
import { ProjectIndexer } from './project-indexer.service.js';
import { SearchController } from './search.controller.js';
import { SearchService } from './search.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [SearchController],
  providers: [
    EmbeddingsService,
    PortfolioTools,
    ProjectIndexer,
    ProjectIndexListener,
    SearchService,
  ],
  exports: [EmbeddingsService, PortfolioTools, ProjectIndexer, SearchService],
})
export class SearchModule {}
