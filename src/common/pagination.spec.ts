import { paginationQuerySchema } from './pagination.js';

describe('paginationQuerySchema', () => {
  it('uses page 1 with 10 items by default', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, pageSize: 10 });
  });

  it('turns the text of the query string into numbers', () => {
    expect(paginationQuerySchema.parse({ page: '2', pageSize: '5' })).toEqual({
      page: 2,
      pageSize: 5,
    });
  });

  it('accepts at most 50 items per page', () => {
    const at = (pageSize: string) =>
      paginationQuerySchema.safeParse({ page: '1', pageSize }).success;

    expect(at('50')).toBe(true);
    expect(at('51')).toBe(false);
  });

  it('rejects a page below 1', () => {
    const result = paginationQuerySchema.safeParse({
      page: '0',
      pageSize: '10',
    });

    expect(result.success).toBe(false);
  });
});
