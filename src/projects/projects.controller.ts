import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { Project } from '../generated/prisma/client.js';
import {
  type CreateProjectDto,
  createProjectSchema,
  type ListProjectsQuery,
  listProjectsQuerySchema,
  type UpdateProjectDto,
  updateProjectSchema,
} from './project.schemas.js';
import { ProjectsService } from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll(
    @Query({ schema: listProjectsQuerySchema }) query: ListProjectsQuery,
  ): Promise<Project[]> {
    return this.projectsService.findAll(query.published);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Project> {
    return this.projectsService.findOne(id);
  }

  @Post()
  async create(
    @Body({ schema: createProjectSchema }) input: CreateProjectDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Project> {
    const project = await this.projectsService.create(input);
    response.location(`/projects/${project.id}`);
    return project;
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  publish(@Param('id', ParseUUIDPipe) id: string): Promise<Project> {
    return this.projectsService.publish(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateProjectSchema }) input: UpdateProjectDto,
  ): Promise<Project> {
    return this.projectsService.update(id, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.projectsService.remove(id);
  }
}
