import { cosineDistance } from '../search/cosine-distance.js';
import {
  createFakeEmbeddingModel,
  EMBEDDING_DIMENSIONS,
  fakeEmbedding,
} from './fake-embeddings.js';

describe('fakeEmbedding', () => {
  it('has the size of embeddinggemma and length 1', () => {
    const vector = fakeEmbedding('Fila de pedidos com RabbitMQ');

    expect(vector).toHaveLength(EMBEDDING_DIMENSIONS);
    expect(Math.hypot(...vector)).toBeCloseTo(1);
  });

  it('gives the same vector to the same text', () => {
    expect(fakeEmbedding('Já usou filas?')).toEqual(
      fakeEmbedding('Já usou filas?'),
    );
  });

  it('puts texts that share words closer', () => {
    const question = fakeEmbedding('projeto com filas de pedidos');
    const queue = fakeEmbedding('Processamento de pedidos com filas');
    const blog = fakeEmbedding('Blog pessoal em Markdown');

    expect(cosineDistance(question, queue)).toBeLessThan(
      cosineDistance(question, blog),
    );
  });

  it('ignores case and accents', () => {
    expect(fakeEmbedding('Mensageria e Ônibus')).toEqual(
      fakeEmbedding('mensageria e onibus'),
    );
  });

  it('still has a direction for a text without words', () => {
    expect(Math.hypot(...fakeEmbedding('?!'))).toBe(1);
  });
});

describe('createFakeEmbeddingModel', () => {
  it('answers one vector for each text', async () => {
    const model = createFakeEmbeddingModel();

    const result = await model.doEmbed({ values: ['a', 'b'] });

    expect(result.embeddings).toEqual([fakeEmbedding('a'), fakeEmbedding('b')]);
  });
});
