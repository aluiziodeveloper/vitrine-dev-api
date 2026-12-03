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
  Put,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  type CreateProjectDto,
  createProjectSchema,
  type ListProjectsQuery,
  listProjectsQuerySchema,
  type SetProjectTechnologiesDto,
  setProjectTechnologiesSchema,
  type UpdateProjectDto,
  updateProjectSchema,
} from './project.schemas.js';
import {
  type ProjectWithTechnologies,
  ProjectsService,
} from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll(
    @Query({ schema: listProjectsQuerySchema }) query: ListProjectsQuery,
  ): Promise<ProjectWithTechnologies[]> {
    return this.projectsService.findAll(query.published);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProjectWithTechnologies> {
    return this.projectsService.findOne(id);
  }

  @Post()
  async create(
    @Body({ schema: createProjectSchema }) input: CreateProjectDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ProjectWithTechnologies> {
    const project = await this.projectsService.create(input);
    response.location(`/projects/${project.id}`);
    return project;
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  publish(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProjectWithTechnologies> {
    return this.projectsService.publish(id);
  }

  @Post(':id/feature')
  @HttpCode(HttpStatus.OK)
  feature(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProjectWithTechnologies> {
    return this.projectsService.feature(id);
  }

  @Post(':id/unfeature')
  @HttpCode(HttpStatus.OK)
  unfeature(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProjectWithTechnologies> {
    return this.projectsService.unfeature(id);
  }

  @Post(':id/unpublish')
  @HttpCode(HttpStatus.OK)
  unpublish(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ProjectWithTechnologies> {
    return this.projectsService.unpublish(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateProjectSchema }) input: UpdateProjectDto,
  ): Promise<ProjectWithTechnologies> {
    return this.projectsService.update(id, input);
  }

  @Put(':id/technologies')
  setTechnologies(
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: setProjectTechnologiesSchema })
    input: SetProjectTechnologiesDto,
  ): Promise<ProjectWithTechnologies> {
    return this.projectsService.setTechnologies(id, input.technologyIds);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.projectsService.remove(id);
  }
}
