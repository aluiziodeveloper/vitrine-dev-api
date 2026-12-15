import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  Logger,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';

@Injectable()
export class ResponseTimeInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    // Only HTTP has a response to time: an agent function (type 'ai') goes through.
    if (context.getType<string>() !== 'http') {
      return next.handle();
    }
    const start = performance.now();
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const handler = `${context.getClass().name}.${context.getHandler().name}`;

    response.once('finish', () => {
      const ms = Math.round(performance.now() - start);
      this.logger.log(
        `${request.method} ${request.originalUrl} ${response.statusCode} ${ms}ms ${handler} id=${response.locals.requestId}`,
      );
    });
    return next.handle();
  }
}
