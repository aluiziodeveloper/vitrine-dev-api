import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type {
  CreateProjectInput,
  Project,
  UpdateProjectInput,
} from './project.js';
import { ProjectsService } from './projects.service.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll(@Query('published') published?: string): Project[] {
    if (published === undefined) {
      return this.projectsService.findAll();
    }
    return this.projectsService.findAll(published === 'true');
  }

  @Get(':id')
  findOne(@Param('id') id: string): Project | undefined {
    return this.projectsService.findOne(id);
  }

  @Post()
  create(
    @Body() input: CreateProjectInput,
    @Res({ passthrough: true }) response: Response,
  ): Project {
    const project = this.projectsService.create(input);
    response.location(`/projects/${project.id}`);
    return project;
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  publish(@Param('id') id: string): Project | undefined {
    return this.projectsService.publish(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() input: UpdateProjectInput,
  ): Project | undefined {
    return this.projectsService.update(id, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): void {
    this.projectsService.remove(id);
  }
}
