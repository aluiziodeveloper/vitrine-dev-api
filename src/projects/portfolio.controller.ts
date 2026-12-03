import { Public } from '@nestjs/authentication';
import { Controller, Get, Param, Query } from '@nestjs/common';
import type { Page } from '../common/pagination.js';
import {
  type PortfolioQuery,
  portfolioQuerySchema,
} from './project.schemas.js';
import {
  type ProjectWithTechnologies,
  ProjectsService,
} from './projects.service.js';

@Public()
@Controller('portfolio')
export class PortfolioController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get('projects')
  findPublished(
    @Query({ schema: portfolioQuerySchema }) query: PortfolioQuery,
  ): Promise<Page<ProjectWithTechnologies>> {
    return this.projectsService.findPublished(query);
  }

  @Get('projects/:slug')
  findPublishedBySlug(
    @Param('slug') slug: string,
  ): Promise<ProjectWithTechnologies> {
    return this.projectsService.findPublishedBySlug(slug);
  }
}
