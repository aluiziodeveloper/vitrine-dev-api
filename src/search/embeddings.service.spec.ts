import { AiModule } from '@nestjs/ai';
import { FakeEmbeddingModel } from '@nestjs/ai/testing';
import { Test } from '@nestjs/testing';
import {
  DOCUMENT_PREFIX,
  EmbeddingsService,
  QUERY_PREFIX,
} from './embeddings.service.js';

describe('EmbeddingsService', () => {
  let service: EmbeddingsService;
  let model: FakeEmbeddingModel;

  beforeEach(async () => {
    // Each text gets a vector with its length, so the test can tell them apart.
    model = new FakeEmbeddingModel((call) => ({
      embeddings: call.values.map((value) => [value.length, 1]),
    }));
    const module = await Test.createTestingModule({
      imports: [
        AiModule.forRoot({
          embeddingModels: { default: model },
          embeddingDefaults: { retry: false },
        }),
      ],
      providers: [EmbeddingsService],
    }).compile();

    service = module.get(EmbeddingsService);
  });

  it('sends a question with the query prefix', async () => {
    const vector = await service.embedQuery('Já usou filas?');

    expect(model.lastCall?.values).toEqual([`${QUERY_PREFIX}Já usou filas?`]);
    expect(vector).toEqual([QUERY_PREFIX.length + 14, 1]);
  });

  it('sends the documents with the document prefix, in order', async () => {
    const vectors = await service.embedDocuments([
      'Blog',
      'Chat em tempo real',
    ]);

    expect(model.calls.flatMap((call) => call.values)).toEqual([
      `${DOCUMENT_PREFIX}Blog`,
      `${DOCUMENT_PREFIX}Chat em tempo real`,
    ]);
    expect(vectors).toEqual([
      [DOCUMENT_PREFIX.length + 4, 1],
      [DOCUMENT_PREFIX.length + 18, 1],
    ]);
  });
});
