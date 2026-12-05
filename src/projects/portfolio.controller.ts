import { Public } from '@nestjs/authentication';
import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { ApiError } from '../common/api-docs.js';
import { type Page, pageSchema } from '../common/pagination.js';
import {
  type PortfolioQuery,
  portfolioQuerySchema,
  projectSchema,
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
  @ApiOkResponse({ standardSchema: pageSchema(projectSchema) })
  findPublished(
    @Query({ schema: portfolioQuerySchema }) query: PortfolioQuery,
  ): Promise<Page<ProjectWithTechnologies>> {
    return this.projectsService.findPublished(query);
  }

  @Get('projects/:slug')
  @ApiOkResponse({ standardSchema: projectSchema })
  @ApiError(404, 'Projeto não encontrado, ou ainda não publicado (RN01)')
  findPublishedBySlug(
    @Param('slug') slug: string,
  ): Promise<ProjectWithTechnologies> {
    return this.projectsService.findPublishedBySlug(slug);
  }
}
