import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

// The ids a client may send; the error body's schema accepts the same (ErrorResponse).
export const REQUEST_ID_PATTERN = /^[\w-]{1,64}$/;

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(request: Request, response: Response, next: NextFunction) {
    const received = request.header('x-request-id');
    const id =
      received && REQUEST_ID_PATTERN.test(received) ? received : randomUUID();
    response.locals.requestId = id;
    response.setHeader('X-Request-Id', id);
    next();
  }
}
