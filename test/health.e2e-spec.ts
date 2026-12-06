import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { healthSchema } from './../src/health/health.schemas.js';
import { createE2eApp } from './e2e-app.js';

describe('Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    app = await createE2eApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('answers that the process is alive, without a token', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(response.body).toMatchObject({ status: 'ok' });
    expect(() => healthSchema.parse(response.body)).not.toThrow();
  });

  it('answers that the database is ready, without a token', async () => {
    const response = await request(app.getHttpServer())
      .get('/health/ready')
      .expect(200);

    expect(response.body).toMatchObject({
      status: 'ok',
      info: { database: { status: 'up' } },
    });
    expect(() => healthSchema.parse(response.body)).not.toThrow();
  });
});
