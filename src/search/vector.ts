// pgvector reads a vector as the text '[0.1,0.2,...]'; the SQL adds the ::vector cast.
export function toVector(values: number[]): string {
  return `[${values.join(',')}]`;
}
