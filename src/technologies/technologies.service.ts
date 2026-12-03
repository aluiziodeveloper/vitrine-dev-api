import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Technology } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateTechnologyDto } from './technology.schemas.js';

@Injectable()
export class TechnologiesService {
  constructor(private readonly prisma: PrismaService) {}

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
    await this.prisma.technology.delete({ where: { id } });
  }
}
