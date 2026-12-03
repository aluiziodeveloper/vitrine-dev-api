import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { toHttpException } from './prisma-errors.js';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('Prisma error', {
    code,
    clientVersion: '7.10.1',
  });

describe('toHttpException', () => {
  it('turns a unique constraint violation (P2002) into 409', () => {
    expect(toHttpException(prismaError('P2002'))).toBeInstanceOf(
      ConflictException,
    );
  });

  it('turns a missing record (P2025) into 404', () => {
    expect(toHttpException(prismaError('P2025'))).toBeInstanceOf(
      NotFoundException,
    );
  });

  it('turns a transaction conflict (P2034) into 409', () => {
    expect(toHttpException(prismaError('P2034'))).toBeInstanceOf(
      ConflictException,
    );
  });

  it('leaves the other errors untouched', () => {
    expect(toHttpException(prismaError('P2003'))).toBeUndefined();
  });
});
