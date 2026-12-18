import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/**
 * One log line per response, whoever answered it: the handler, a guard (401,
 * 429), a pipe or the router (404). A middleware runs before all of them; an
 * interceptor only sees the requests the guards let through.
 */
@Injectable()
export class AccessLogMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: Request, response: Response, next: NextFunction) {
    const start = performance.now();
    response.once('finish', () => {
      const ms = Math.round(performance.now() - start);
      // The pattern Express matched, as /projects/:id: no id in the log; "-" for no route.
      const route: unknown = request.route?.path;
      this.logger.log(
        `${request.method} ${request.originalUrl} ${response.statusCode} ${ms}ms route=${typeof route === 'string' ? route : '-'} id=${response.locals.requestId}`,
      );
    });
    next();
  }
}
