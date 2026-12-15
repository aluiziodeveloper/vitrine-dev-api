import { FakeEmbeddingModel } from '@nestjs/ai/testing';

// The same size as embeddinggemma's vectors, so the database column fits both.
export const EMBEDDING_DIMENSIONS = 768;

/**
 * A vector without a model: each word adds 1 to a position chosen by its hash.
 * Texts that share words end up close; it is enough for the tests, not for meaning.
 */
export function fakeEmbedding(text: string): number[] {
  const vector = Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0);
  for (const word of words(text)) {
    vector[hash(word) % EMBEDDING_DIMENSIONS] += 1;
  }
  const length = Math.hypot(...vector);
  // A text with no words still needs a vector with a direction.
  return length === 0 ? unitVector() : vector.map((value) => value / length);
}

// Answers every call, with one vector for each text it receives.
export function createFakeEmbeddingModel(): FakeEmbeddingModel {
  return new FakeEmbeddingModel(
    (call) => ({ embeddings: call.values.map(fakeEmbedding) }),
    { modelId: 'fake-embedding-model' },
  );
}

function words(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 0);
}

// FNV-1a: a small, stable hash; the same word always lands in the same position.
function hash(word: string): number {
  let result = 2166136261;
  for (const char of word) {
    result ^= char.charCodeAt(0);
    result = Math.imul(result, 16777619) >>> 0;
  }
  return result;
}

function unitVector(): number[] {
  const vector = Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0);
  vector[0] = 1;
  return vector;
}
