import { toVector } from './vector.js';

describe('toVector', () => {
  it('writes the vector the way pgvector reads it', () => {
    expect(toVector([0.1, -2, 3])).toBe('[0.1,-2,3]');
  });
});
