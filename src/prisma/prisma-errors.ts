import {
  ConflictException,
  type HttpException,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';

export function toHttpException(
  error: Prisma.PrismaClientKnownRequestError,
): HttpException | undefined {
  switch (error.code) {
    case 'P2002':
      return new ConflictException(
        'A record with the same unique value already exists',
      );
    case 'P2025':
      return new NotFoundException('Record not found');
    case 'P2034':
      return new ConflictException(
        'The request conflicted with another one; try again',
      );
    default:
      return undefined;
  }
}
