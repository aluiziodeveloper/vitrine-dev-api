import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { type OwnerRequests, signInAsOwner } from './owner.js';

describe('AI (e2e)', () => {
  let app: INestApplication<App>;
  let owner: OwnerRequests;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    owner = await signInAsOwner(app);
  });

  afterEach(async () => {
    await app.close();
  });

  it('reports the status of the model', async () => {
    const response = await owner.get('/ai/status').expect(200);

    expect(response.body).toEqual({
      provider: 'fake',
      model: 'fake-model',
      answer: 'ok',
      outputTokens: 10,
      ms: expect.any(Number),
    });
  });

  it('is only for the owner', async () => {
    await request(app.getHttpServer()).get('/ai/status').expect(401);
  });
});
