import { randomUUID } from 'node:crypto';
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

@Controller('projects')
export class ProjectsController {
  private readonly projects: Project[] = [
    {
      id: 'dafc2486-6bc4-4734-aa49-c300dc4c38de',
      title: 'API de Tarefas',
      summary: 'Uma API REST de lista de tarefas, com testes.',
      published: true,
    },
    {
      id: 'b444b5fa-3370-4a0c-87e7-adef1ad71b27',
      title: 'Vitrine Dev',
      summary: null,
      published: false,
    },
  ];

  @Get()
  findAll(@Query('published') published?: string): Project[] {
    if (published === undefined) {
      return this.projects;
    }
    return this.projects.filter(
      (project) => project.published === (published === 'true'),
    );
  }

  @Get(':id')
  findOne(@Param('id') id: string): Project | undefined {
    return this.projects.find((project) => project.id === id);
  }

  @Post()
  create(
    @Body() input: CreateProjectInput,
    @Res({ passthrough: true }) response: Response,
  ): Project {
    const project: Project = {
      id: randomUUID(),
      title: input.title,
      summary: input.summary ?? null,
      published: false,
    };
    this.projects.push(project);
    response.location(`/projects/${project.id}`);
    return project;
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  publish(@Param('id') id: string): Project | undefined {
    const project = this.projects.find((item) => item.id === id);
    if (project) {
      project.published = true;
    }
    return project;
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() input: UpdateProjectInput,
  ): Project | undefined {
    const project = this.projects.find((item) => item.id === id);
    if (project) {
      Object.assign(project, input);
    }
    return project;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string): void {
    const index = this.projects.findIndex((item) => item.id === id);
    if (index !== -1) {
      this.projects.splice(index, 1);
    }
  }
}
