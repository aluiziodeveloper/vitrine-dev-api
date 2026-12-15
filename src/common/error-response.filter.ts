import { AiError } from '@nestjs/ai';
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
import { aiErrorToHttpException } from '../ai/ai-errors.js';
import type { ErrorResponse } from './error-response.schemas.js';

@Catch()
export class ErrorResponseFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorResponseFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    // An agent function (context type 'ai') has no response to write to:
    // the error goes back to @nestjs/ai, which tells the model.
    if (host.getType<string>() !== 'http') {
      throw exception;
    }
    const context = host.switchToHttp();
    const request = context.getRequest<Request>();
    const response = context.getResponse<Response>();
    const requestId = response.locals.requestId as string | undefined;
    const http = this.toHttpException(exception, requestId);
    const status = http.getStatus();

    const body: ErrorResponse = {
      statusCode: status,
      error: STATUS_CODES[status] ?? 'Error',
      ...this.messageOf(http),
      path: request.url,
      requestId,
    };
    response.status(status).json(body);
  }

  private toHttpException(
    exception: unknown,
    requestId: string | undefined,
  ): HttpException {
    if (exception instanceof HttpException) {
      return exception;
    }
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const translated = toHttpException(exception);
      if (translated) {
        return translated;
      }
    }
    if (exception instanceof AiError) {
      const translated = aiErrorToHttpException(exception);
      if (translated) {
        this.logger.warn(`id=${requestId} ${exception.message}`);
        return translated;
      }
    }
    const detail =
      exception instanceof Error ? exception.stack : String(exception);
    this.logger.error(`id=${requestId} ${detail}`);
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
