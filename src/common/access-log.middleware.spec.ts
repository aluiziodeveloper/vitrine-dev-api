import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AccessLogMiddleware } from './access-log.middleware.js';

function fakeHttp(route?: { path: string }) {
  const request = {
    method: 'GET',
    originalUrl: '/projects/abc',
    route,
  } as unknown as Request;
  const response = Object.assign(new EventEmitter(), {
    statusCode: 200,
    locals: { requestId: 'pedido-123' },
  }) as unknown as Response;
  return { request, response };
}

describe('AccessLogMiddleware', () => {
  const middleware = new AccessLogMiddleware();
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lets the request go on, and logs nothing before the response', () => {
    const { request, response } = fakeHttp();
    const next = vi.fn();

    middleware.use(request, response, next);

    expect(next).toHaveBeenCalledOnce();
    expect(log).not.toHaveBeenCalled();
  });

  it('logs the request, the status, the time, the route and the id', () => {
    const { request, response } = fakeHttp({ path: '/projects/:id' });

    middleware.use(request, response, () => {});
    response.emit('finish');

    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(
        /^GET \/projects\/abc 200 \d+ms route=\/projects\/:id id=pedido-123$/,
      ),
    );
  });

  it('logs the status of the answer, whoever set it', () => {
    const { request, response } = fakeHttp();

    middleware.use(request, response, () => {});
    response.statusCode = 401;
    response.emit('finish');

    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/projects\/abc 401 \d+ms route=- /),
    );
  });
});
