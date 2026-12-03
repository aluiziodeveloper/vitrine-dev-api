import { TokenService } from '@nestjs/authentication';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

/**
 * Creates the owner and returns requests that send a token for it.
 * The sign-in has its own tests (auth.e2e-spec.ts): here, no password.
 */
export async function signInAsOwner(app: INestApplication<App>) {
  const prisma = app.get(PrismaService);
  await prisma.user.deleteMany();
  const owner = await prisma.user.create({
    data: { email: 'dono@exemplo.com', passwordHash: 'not used here' },
  });

  const { accessToken } = await app.get(TokenService).issue(owner.id);

  return request
    .agent(app.getHttpServer())
    .auth(accessToken, { type: 'bearer' });
}

export type OwnerRequests = Awaited<ReturnType<typeof signInAsOwner>>;
