import { EventEmitter } from 'node:events';
import {
  type CallHandler,
  type ExecutionContext,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { lastValueFrom, of, throwError } from 'rxjs';
import { ResponseTimeInterceptor } from './response-time.interceptor.js';

function fakeContext(url: string, type = 'http') {
  const response = Object.assign(new EventEmitter(), {
    statusCode: 200,
    locals: { requestId: 'pedido-123' },
  });
  const context = {
    getType: () => type,
    switchToHttp: () => ({
      getRequest: () => ({ method: 'GET', originalUrl: url }),
      getResponse: () => response,
    }),
    getClass: () => ({ name: 'ProjectsController' }),
    getHandler: () => ({ name: 'findOne' }),
  } as unknown as ExecutionContext;
  return { context, response };
}

describe('ResponseTimeInterceptor', () => {
  const interceptor = new ResponseTimeInterceptor();
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lets an agent function through, with nothing to log', async () => {
    const { context } = fakeContext('', 'ai');
    const next: CallHandler = { handle: () => of([{ slug: 'api' }]) };

    const result = await lastValueFrom(interceptor.intercept(context, next));

    expect(result).toEqual([{ slug: 'api' }]);
    expect(log).not.toHaveBeenCalled();
  });

  it('logs the request, the status, the time and the handler', async () => {
    const { context, response } = fakeContext('/projects/abc');
    const next: CallHandler = { handle: () => of({ id: 'abc' }) };

    await lastValueFrom(interceptor.intercept(context, next));
    response.emit('finish');

    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(
        /^GET \/projects\/abc 200 \d+ms ProjectsController\.findOne id=pedido-123$/,
      ),
    );
  });

  it('logs the status the filter sent, not the one before it', async () => {
    const { context, response } = fakeContext('/projects/abc');
    const next: CallHandler = {
      handle: () => throwError(() => new NotFoundException()),
    };

    await expect(
      lastValueFrom(interceptor.intercept(context, next)),
    ).rejects.toThrow(NotFoundException);
    response.statusCode = 404;
    response.emit('finish');

    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/projects\/abc 404 /),
    );
  });
});
