import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';
import { Prisma } from '../generated/prisma/client.js';
import { toHttpException } from '../prisma/prisma-errors.js';

export interface ErrorResponse {
  statusCode: number;
  error: string;
  message: string;
  details?: string[];
  path: string;
}

@Catch()
export class ErrorResponseFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorResponseFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const http = this.toHttpException(exception);
    const status = http.getStatus();
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();

    const body: ErrorResponse = {
      statusCode: status,
      error: STATUS_CODES[status] ?? 'Error',
      ...this.messageOf(http),
      path: request.url,
    };
    response.status(status).json(body);
  }

  private toHttpException(exception: unknown): HttpException {
    if (exception instanceof HttpException) {
      return exception;
    }
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const translated = toHttpException(exception);
      if (translated) {
        return translated;
      }
    }
    this.logger.error(
      exception instanceof Error ? exception.stack : String(exception),
    );
    return new InternalServerErrorException('Internal server error');
  }

  private messageOf(
    http: HttpException,
  ): Pick<ErrorResponse, 'message' | 'details'> {
    const response = http.getResponse();
    const message =
      typeof response === 'object' && 'message' in response
        ? response.message
        : http.message;
    if (Array.isArray(message)) {
      return { message: 'Validation failed', details: message.map(String) };
    }
    return { message: String(message) };
  }
}
