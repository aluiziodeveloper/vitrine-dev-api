import { Controller, Get, Param } from '@nestjs/common';
import {
  type ProjectWithTechnologies,
  ProjectsService,
} from './projects.service.js';

@Controller('portfolio')
export class PortfolioController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get('projects')
  findPublished(): Promise<ProjectWithTechnologies[]> {
    return this.projectsService.findPublished();
  }

  @Get('projects/:slug')
  findPublishedBySlug(
    @Param('slug') slug: string,
  ): Promise<ProjectWithTechnologies> {
    return this.projectsService.findPublishedBySlug(slug);
  }
}
