import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { Page } from '../common/pagination.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateProjectDto,
  PortfolioQuery,
  UpdateProjectDto,
} from './project.schemas.js';
import {
  PROJECT_CHANGED,
  ProjectChangedEvent,
} from './project-changed.event.js';
import { slugify, uniqueSlug } from './slug.js';

const withTechnologies = {
  technologies: { orderBy: { name: 'asc' } },
} satisfies Prisma.ProjectInclude;

const MAX_FEATURED = 3;

export type ProjectWithTechnologies = Prisma.ProjectGetPayload<{
  include: typeof withTechnologies;
}>;

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  findAll(published?: boolean): Promise<ProjectWithTechnologies[]> {
    return this.prisma.project.findMany({
      where: { published },
      orderBy: { createdAt: 'asc' },
      include: withTechnologies,
    });
  }

  async findOne(id: string): Promise<ProjectWithTechnologies> {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: withTechnologies,
    });
    if (!project) {
      throw new NotFoundException(`Project ${id} not found`);
    }
    return project;
  }

  async findPublished(
    query: PortfolioQuery,
  ): Promise<Page<ProjectWithTechnologies>> {
    const { page, pageSize, technology } = query;
    const where: Prisma.ProjectWhereInput = {
      published: true,
      technologies: technology ? { some: { name: technology } } : undefined,
    };
    const [items, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        orderBy: [
          { featuredAt: { sort: 'desc', nulls: 'last' } },
          { createdAt: 'desc' },
          { id: 'asc' },
        ],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: withTechnologies,
      }),
      this.prisma.project.count({ where }),
    ]);
    return { items, page, pageSize, total };
  }

  async findPublishedBySlug(slug: string): Promise<ProjectWithTechnologies> {
    const project = await this.prisma.project.findUnique({
      where: { slug },
      include: withTechnologies,
    });
    if (!project?.published) {
      throw new NotFoundException(`Project ${slug} not found`);
    }
    return project;
  }

  async create(input: CreateProjectDto): Promise<ProjectWithTechnologies> {
    const slug = slugify(input.title);
    const taken = await this.prisma.project.findMany({
      where: { slug: { startsWith: slug } },
      select: { slug: true },
    });
    const project = await this.prisma.project.create({
      data: {
        slug: uniqueSlug(
          slug,
          taken.map((project) => project.slug),
        ),
        title: input.title,
        summary: input.summary,
        description: input.description,
      },
      include: withTechnologies,
    });
    return this.changed(project);
  }

  async publish(id: string): Promise<ProjectWithTechnologies> {
    const project = await this.findOne(id);
    const missing: string[] = [];
    if (!project.summary) {
      missing.push('summary');
    }
    if (project.technologies.length === 0) {
      missing.push('technologies');
    }
    if (missing.length > 0) {
      throw new UnprocessableEntityException(
        `Project cannot be published without: ${missing.join(', ')}`,
      );
    }
    const published = await this.prisma.project.update({
      where: { id },
      data: { published: true },
      include: withTechnologies,
    });
    return this.changed(published);
  }

  async feature(id: string): Promise<ProjectWithTechnologies> {
    const project = await this.findOne(id);
    if (!project.published) {
      throw new UnprocessableEntityException(
        'Only published projects can be featured',
      );
    }
    if (project.featuredAt) {
      return project;
    }
    return this.prisma.$transaction(
      async (tx) => {
        const featured = await tx.project.findMany({
          where: { featuredAt: { not: null } },
          orderBy: { featuredAt: 'asc' },
        });
        if (featured.length >= MAX_FEATURED) {
          await tx.project.update({
            where: { id: featured[0].id },
            data: { featuredAt: null },
          });
        }
        return tx.project.update({
          where: { id },
          data: { featuredAt: new Date() },
          include: withTechnologies,
        });
      },
      { isolationLevel: 'Serializable' },
    );
  }

  async unfeature(id: string): Promise<ProjectWithTechnologies> {
    await this.findOne(id);
    return this.prisma.project.update({
      where: { id },
      data: { featuredAt: null },
      include: withTechnologies,
    });
  }

  async unpublish(id: string): Promise<ProjectWithTechnologies> {
    await this.findOne(id);
    const project = await this.prisma.project.update({
      where: { id },
      data: { published: false, featuredAt: null },
      include: withTechnologies,
    });
    return this.changed(project);
  }

  async update(
    id: string,
    input: UpdateProjectDto,
  ): Promise<ProjectWithTechnologies> {
    await this.findOne(id);
    const project = await this.prisma.project.update({
      where: { id },
      data: input,
      include: withTechnologies,
    });
    return this.changed(project);
  }

  async setTechnologies(
    id: string,
    technologyIds: string[],
  ): Promise<ProjectWithTechnologies> {
    await this.findOne(id);
    const found = await this.prisma.technology.findMany({
      where: { id: { in: technologyIds } },
    });
    const unknown = technologyIds.filter(
      (technologyId) =>
        !found.some((technology) => technology.id === technologyId),
    );
    if (unknown.length > 0) {
      throw new BadRequestException(
        `Unknown technologies: ${unknown.join(', ')}`,
      );
    }
    const project = await this.prisma.project.update({
      where: { id },
      data: {
        technologies: {
          set: technologyIds.map((technologyId) => ({ id: technologyId })),
        },
      },
      include: withTechnologies,
    });
    return this.changed(project);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.project.delete({ where: { id } });
  }

  // The search indexes it in the background (ProjectIndexListener, module 12).
  private changed(project: ProjectWithTechnologies): ProjectWithTechnologies {
    this.events.emit(PROJECT_CHANGED, new ProjectChangedEvent(project.id));
    return project;
  }
}
