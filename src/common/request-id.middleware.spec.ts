import type { Request, Response } from 'express';
import { RequestIdMiddleware } from './request-id.middleware.js';

function run(received?: string) {
  const request = {
    header: (name: string) =>
      name.toLowerCase() === 'x-request-id' ? received : undefined,
  } as unknown as Request;
  const response = {
    locals: {},
    setHeader: vi.fn(),
  } as unknown as Response;
  const next = vi.fn();

  new RequestIdMiddleware().use(request, response, next);

  expect(next).toHaveBeenCalled();
  expect(response.setHeader).toHaveBeenCalledWith(
    'X-Request-Id',
    response.locals.requestId,
  );
  return response.locals.requestId as string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('RequestIdMiddleware', () => {
  it('keeps the id the client sent', () => {
    expect(run('pedido-123')).toBe('pedido-123');
  });

  it('creates an id when the request has none', () => {
    expect(run()).toMatch(UUID);
  });

  it('replaces an id with strange characters or too long', () => {
    expect(run('abc\ndef')).toMatch(UUID);
    expect(run('a'.repeat(65))).toMatch(UUID);
  });
});
