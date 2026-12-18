import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { Technology } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  PROJECT_CHANGED,
  ProjectChangedEvent,
} from '../projects/project-changed.event.js';
import type { CreateTechnologyDto } from './technology.schemas.js';

@Injectable()
export class TechnologiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: EventEmitter2,
  ) {}

  findAll(): Promise<Technology[]> {
    return this.prisma.technology.findMany({ orderBy: { name: 'asc' } });
  }

  async findOne(id: string): Promise<Technology> {
    const technology = await this.prisma.technology.findUnique({
      where: { id },
    });
    if (!technology) {
      throw new NotFoundException(`Technology ${id} not found`);
    }
    return technology;
  }

  async create(input: CreateTechnologyDto): Promise<Technology> {
    const existing = await this.prisma.technology.findUnique({
      where: { name: input.name },
    });
    if (existing) {
      throw new ConflictException(`Technology ${existing.name} already exists`);
    }
    return this.prisma.technology.create({ data: input });
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    // The projects that named it, read before the link is gone.
    const projects = await this.prisma.project.findMany({
      where: { technologies: { some: { id } } },
      select: { id: true },
    });
    await this.prisma.technology.delete({ where: { id } });
    // Their text changed: the search index has to follow (module 12).
    for (const project of projects) {
      this.events.emit(PROJECT_CHANGED, new ProjectChangedEvent(project.id));
    }
  }
}
