import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmbeddingsService } from './embeddings.service.js';
import { projectText } from './project-text.js';
import { toVector } from './vector.js';

const withTechnologies = { technologies: true } as const;

@Injectable()
export class ProjectIndexer {
  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingsService,
  ) {}

  /** A published project gets a fresh vector; any other loses it. */
  async index(id: string): Promise<void> {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: withTechnologies,
    });
    if (!project) {
      return;
    }
    if (!project.published) {
      await this.clear(id);
      return;
    }
    const [embedding] = await this.embeddings.embedDocuments([
      projectText(project),
    ]);
    await this.save(id, embedding);
  }

  /** Every published project again, in one call to the model. Returns how many. */
  async reindexPublished(): Promise<number> {
    const projects = await this.prisma.project.findMany({
      where: { published: true },
      include: withTechnologies,
    });
    if (projects.length > 0) {
      const embeddings = await this.embeddings.embedDocuments(
        projects.map(projectText),
      );
      for (const [i, project] of projects.entries()) {
        await this.save(project.id, embeddings[i]);
      }
    }
    await this.prisma
      .$executeRaw`UPDATE projects SET embedding = NULL WHERE NOT published`;
    return projects.length;
  }

  // The Prisma Client does not know the vector type: plain SQL, with the values as parameters.
  private async save(id: string, embedding: number[]): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE projects SET embedding = ${toVector(embedding)}::vector
      WHERE id = ${id}::uuid`;
  }

  private async clear(id: string): Promise<void> {
    await this.prisma
      .$executeRaw`UPDATE projects SET embedding = NULL WHERE id = ${id}::uuid`;
  }
}
