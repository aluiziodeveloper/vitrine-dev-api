import { AiOutputError } from '@nestjs/ai';
import {
  type ArgumentsHost,
  BadRequestException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { ErrorResponseFilter } from './error-response.filter.js';

function fakeHost(url: string, type = 'http') {
  const response = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
    locals: { requestId: 'pedido-123' },
  };
  const host = {
    getType: () => type,
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => ({ url }),
    }),
  } as unknown as ArgumentsHost;
  return { host, response };
}

describe('ErrorResponseFilter', () => {
  const filter = new ErrorResponseFilter();

  it('answers an HttpException with its status and message', () => {
    const { host, response } = fakeHost('/projects/abc');

    filter.catch(new NotFoundException('Project abc not found'), host);

    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 404,
      error: 'Not Found',
      message: 'Project abc not found',
      path: '/projects/abc',
      requestId: 'pedido-123',
    });
  });

  it('moves a list of messages to details', () => {
    const { host, response } = fakeHost('/projects');

    filter.catch(
      new BadRequestException(['title: Too small', 'summary: Too big']),
      host,
    );

    expect(response.json).toHaveBeenCalledWith({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Validation failed',
      details: ['title: Too small', 'summary: Too big'],
      path: '/projects',
      requestId: 'pedido-123',
    });
  });

  it('translates the Prisma errors', () => {
    const { host, response } = fakeHost('/technologies');
    const error = new Prisma.PrismaClientKnownRequestError('Prisma error', {
      code: 'P2002',
      clientVersion: '7.10.1',
    });

    filter.catch(error, host);

    expect(response.status).toHaveBeenCalledWith(409);
  });

  it('answers 502 to an AI answer outside the schema, and logs it', () => {
    const { host, response } = fakeHost('/projects/drafts');
    const log = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});

    filter.catch(
      new AiOutputError('does not match the schema', '{"projeto":"API"}'),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(502);
    expect(log).toHaveBeenCalledWith('id=pedido-123 does not match the schema');
  });

  it('gives the error back to an agent function, which has no response', () => {
    const { host, response } = fakeHost('', 'ai');
    const error = new NotFoundException('Project not found');

    expect(() => filter.catch(error, host)).toThrow(error);
    expect(response.json).not.toHaveBeenCalled();
  });

  it('hides an unexpected error behind a 500, and logs it', () => {
    const { host, response } = fakeHost('/projects');
    const log = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});

    filter.catch(new Error('database password is wrong'), host);

    expect(response.json).toHaveBeenCalledWith({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Internal server error',
      path: '/projects',
      requestId: 'pedido-123',
    });
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining(
        'id=pedido-123 Error: database password is wrong',
      ),
    );
  });
});
