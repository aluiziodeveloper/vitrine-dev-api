import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('Request id (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('answers with the id the client sent', async () => {
    const response = await request(app.getHttpServer())
      .get('/')
      .set('X-Request-Id', 'pedido-123')
      .expect(200);

    expect(response.headers['x-request-id']).toBe('pedido-123');
  });

  it('creates an id when the client sends none', async () => {
    const response = await request(app.getHttpServer()).get('/').expect(200);

    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('puts the id in the error body, even for an unknown route', async () => {
    const response = await request(app.getHttpServer())
      .get('/nao-existe')
      .set('X-Request-Id', 'pedido-123')
      .expect(404);

    expect(response.body.requestId).toBe('pedido-123');
  });
});
