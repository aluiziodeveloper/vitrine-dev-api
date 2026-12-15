/**
 * 0 when the vectors point the same way, 1 when they have nothing in common, up to 2 when opposite.
 * The same number pgvector's <=> operator gives.
 */
export function cosineDistance(a: number[], b: number[]): number {
  let dot = 0;
  let lengthA = 0;
  let lengthB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    lengthA += a[i] * a[i];
    lengthB += b[i] * b[i];
  }
  return 1 - dot / Math.sqrt(lengthA * lengthB);
}
