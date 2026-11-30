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
import type { Project } from './project.js';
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
  ): Project[] {
    return this.projectsService.findAll(query.published);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Project {
    return this.projectsService.findOne(id);
  }

  @Post()
  create(
    @Body({ schema: createProjectSchema }) input: CreateProjectDto,
    @Res({ passthrough: true }) response: Response,
  ): Project {
    const project = this.projectsService.create(input);
    response.location(`/projects/${project.id}`);
    return project;
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  publish(@Param('id', ParseUUIDPipe) id: string): Project {
    return this.projectsService.publish(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateProjectSchema }) input: UpdateProjectDto,
  ): Project {
    return this.projectsService.update(id, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): void {
    this.projectsService.remove(id);
  }
}
