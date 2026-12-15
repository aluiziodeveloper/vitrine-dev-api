import { AiModule } from '@nestjs/ai';
import { FakeEmbeddingModel } from '@nestjs/ai/testing';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { FakePrismaService } from '../prisma/prisma.service.fake.js';
import { EmbeddingsService, QUERY_PREFIX } from './embeddings.service.js';
import { SearchService } from './search.service.js';

describe('SearchService', () => {
  let service: SearchService;
  let prisma: FakePrismaService;
  let model: FakeEmbeddingModel;

  beforeEach(async () => {
    prisma = new FakePrismaService();
    model = new FakeEmbeddingModel((call) => ({
      embeddings: call.values.map(() => [0.5, -1]),
    }));
    const module = await Test.createTestingModule({
      imports: [
        AiModule.forRoot({
          embeddingModels: { default: model },
          embeddingDefaults: { retry: false },
        }),
      ],
      providers: [
        SearchService,
        EmbeddingsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(SearchService);
  });

  it('turns the text into a vector with the query prefix', async () => {
    await service.search('app de celular', 3);

    expect(model.lastCall?.values).toEqual([`${QUERY_PREFIX}app de celular`]);
  });

  it('compares the vector only with the published projects, the closest first', async () => {
    await service.search('app de celular', 3);

    const [query] = prisma.rawQueries;
    expect(query.sql).toContain('WHERE published AND embedding IS NOT NULL');
    expect(query.sql).toContain('ORDER BY embedding <=> ?::vector');
    expect(query.values).toEqual(['[0.5,-1]', '[0.5,-1]', 3]);
  });

  it('answers the rows of the database', async () => {
    const rows = [{ slug: 'app-de-treinos', title: 'App', distance: 0.31 }];
    prisma.rawRows = rows;

    await expect(service.search('app de celular', 3)).resolves.toEqual(rows);
  });
});
