import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { SearchModule } from '../search/search.module.js';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';
import { PortfolioController } from './portfolio.controller.js';
import { ProjectDraftService } from './project-draft.service.js';

@Module({
  imports: [PrismaModule, SearchModule],
  controllers: [ProjectsController, PortfolioController],
  providers: [ProjectsService, ProjectDraftService],
})
export class ProjectsModule {}
