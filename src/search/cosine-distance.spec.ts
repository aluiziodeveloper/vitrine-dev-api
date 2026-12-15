import { cosineDistance } from './cosine-distance.js';

describe('cosineDistance', () => {
  it('is 0 for vectors that point the same way', () => {
    expect(cosineDistance([1, 2, 3], [2, 4, 6])).toBeCloseTo(0);
  });

  it('is 1 for vectors with nothing in common', () => {
    expect(cosineDistance([1, 0], [0, 1])).toBeCloseTo(1);
  });

  it('is 2 for opposite vectors', () => {
    expect(cosineDistance([1, 0], [-1, 0])).toBeCloseTo(2);
  });
});
