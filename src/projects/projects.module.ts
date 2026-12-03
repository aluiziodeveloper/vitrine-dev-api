import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';
import { PortfolioController } from './portfolio.controller.js';

@Module({
  imports: [PrismaModule],
  controllers: [ProjectsController, PortfolioController],
  providers: [ProjectsService],
})
export class ProjectsModule {}
