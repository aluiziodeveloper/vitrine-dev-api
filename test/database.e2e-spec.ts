import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import { createE2eApp } from './e2e-app.js';

describe('Database (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createE2eApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('has the extensions the schema asks for', async () => {
    const rows = await app.get(PrismaService).$queryRaw<{ extname: string }[]>`
      SELECT extname FROM pg_extension ORDER BY extname`;

    expect(rows.map((row) => row.extname)).toEqual(
      expect.arrayContaining(['citext', 'vector']),
    );
  });

  it('measures the cosine distance between two vectors', async () => {
    const [row] = await app.get(PrismaService).$queryRaw<
      { distance: number }[]
    >`SELECT '[1,0]'::vector <=> '[0,1]'::vector AS distance`;

    expect(row.distance).toBe(1);
  });
});
