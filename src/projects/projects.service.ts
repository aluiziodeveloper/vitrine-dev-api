import { Injectable, NotFoundException } from '@nestjs/common';
import type { Project } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateProjectDto, UpdateProjectDto } from './project.schemas.js';
import { slugify, uniqueSlug } from './slug.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(published?: boolean): Promise<Project[]> {
    return this.prisma.project.findMany({
      where: { published },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string): Promise<Project> {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project ${id} not found`);
    }
    return project;
  }

  async create(input: CreateProjectDto): Promise<Project> {
    const slug = slugify(input.title);
    const taken = await this.prisma.project.findMany({
      where: { slug: { startsWith: slug } },
      select: { slug: true },
    });
    return this.prisma.project.create({
      data: {
        slug: uniqueSlug(
          slug,
          taken.map((project) => project.slug),
        ),
        title: input.title,
        summary: input.summary,
      },
    });
  }

  async publish(id: string): Promise<Project> {
    await this.findOne(id);
    return this.prisma.project.update({
      where: { id },
      data: { published: true },
    });
  }

  async update(id: string, input: UpdateProjectDto): Promise<Project> {
    await this.findOne(id);
    return this.prisma.project.update({ where: { id }, data: input });
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.project.delete({ where: { id } });
  }
}
