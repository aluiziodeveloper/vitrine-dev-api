import { randomUUID } from 'node:crypto';
import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import type { CreateProjectInput, Project } from './project.js';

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
  create(@Body() input: CreateProjectInput): Project {
    const project: Project = {
      id: randomUUID(),
      title: input.title,
      summary: input.summary ?? null,
      published: false,
    };
    this.projects.push(project);
    return project;
  }
}
