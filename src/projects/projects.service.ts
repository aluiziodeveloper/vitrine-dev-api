import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Project, UpdateProjectInput } from './project.js';
import type { CreateProjectDto } from './project.schemas.js';
import { slugify, uniqueSlug } from './slug.js';

@Injectable()
export class ProjectsService {
  private readonly projects: Project[] = [
    {
      id: 'dafc2486-6bc4-4734-aa49-c300dc4c38de',
      slug: 'api-de-tarefas',
      title: 'API de Tarefas',
      summary: 'Uma API REST de lista de tarefas, com testes.',
      published: true,
    },
    {
      id: 'b444b5fa-3370-4a0c-87e7-adef1ad71b27',
      slug: 'vitrine-dev',
      title: 'Vitrine Dev',
      summary: null,
      published: false,
    },
  ];

  findAll(published?: boolean): Project[] {
    if (published === undefined) {
      return this.projects;
    }
    return this.projects.filter((project) => project.published === published);
  }

  findOne(id: string): Project {
    const project = this.projects.find((item) => item.id === id);
    if (!project) {
      throw new NotFoundException(`Project ${id} not found`);
    }
    return project;
  }

  create(input: CreateProjectDto): Project {
    const taken = this.projects.map((project) => project.slug);
    const project: Project = {
      id: randomUUID(),
      slug: uniqueSlug(slugify(input.title), taken),
      title: input.title,
      summary: input.summary ?? null,
      published: false,
    };
    this.projects.push(project);
    return project;
  }

  publish(id: string): Project {
    const project = this.findOne(id);
    project.published = true;
    return project;
  }

  update(id: string, input: UpdateProjectInput): Project {
    const project = this.findOne(id);
    Object.assign(project, input);
    return project;
  }

  remove(id: string): void {
    const project = this.findOne(id);
    this.projects.splice(this.projects.indexOf(project), 1);
  }
}
