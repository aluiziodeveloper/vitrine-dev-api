import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  CreateProjectInput,
  Project,
  UpdateProjectInput,
} from './project.js';

@Injectable()
export class ProjectsService {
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

  create(input: CreateProjectInput): Project {
    const project: Project = {
      id: randomUUID(),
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
