import { AiService } from '@nestjs/ai';
import { Injectable } from '@nestjs/common';

// embeddinggemma's model card: the question and the document get different prefixes.
export const QUERY_PREFIX = 'task: search result | query: ';
export const DOCUMENT_PREFIX = 'title: none | text: ';

@Injectable()
export class EmbeddingsService {
  constructor(private readonly ai: AiService) {}

  /** The vector of what someone is looking for (a search, a question). */
  async embedQuery(text: string): Promise<number[]> {
    const { embedding } = await this.ai.embed({
      label: 'embed-query',
      value: QUERY_PREFIX + text,
    });
    return embedding;
  }

  /** The vectors of the texts to be found, in the same order. */
  async embedDocuments(texts: string[]): Promise<number[][]> {
    const { embeddings } = await this.ai.embedMany({
      label: 'embed-documents',
      values: texts.map((text) => DOCUMENT_PREFIX + text),
    });
    return embeddings;
  }
}
