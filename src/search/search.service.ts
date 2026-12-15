import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmbeddingsService } from './embeddings.service.js';
import type { SearchResult } from './search.schemas.js';
import { toVector } from './vector.js';

@Injectable()
export class SearchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: EmbeddingsService,
  ) {}

  /** The published projects closest in meaning to the text, the closest first. */
  async search(text: string, limit: number): Promise<SearchResult[]> {
    const vector = toVector(await this.embeddings.embedQuery(text));
    // <=> is pgvector's cosine distance; ORDER BY it with LIMIT is what the HNSW index answers.
    // RN01: only published projects, and only those that already have a vector.
    return this.prisma.$queryRaw<SearchResult[]>`
      SELECT slug, title, embedding <=> ${vector}::vector AS distance
      FROM projects
      WHERE published AND embedding IS NOT NULL
      ORDER BY embedding <=> ${vector}::vector
      LIMIT ${limit}`;
  }
}
