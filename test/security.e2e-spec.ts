import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import type { Env } from './../src/config/env.js';
import { setupApp } from './../src/setup-app.js';

describe('Security (e2e)', () => {
  let app: INestApplication<App>;
  let site: string;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupApp(app);
    await app.init();
    site = app
      .get<ConfigService<Env, true>>(ConfigService)
      .get('CORS_ORIGIN', { infer: true });
  });

  afterEach(async () => {
    await app.close();
  });

  it('lets the site read the portfolio', async () => {
    const response = await request(app.getHttpServer())
      .get('/portfolio/projects')
      .set('Origin', site)
      .expect(200);

    expect(response.headers['access-control-allow-origin']).toBe(site);
  });

  it('answers the preflight of the contact form', async () => {
    const response = await request(app.getHttpServer())
      .options('/contact-messages')
      .set('Origin', site)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type')
      .expect(204);

    expect(response.headers['access-control-allow-origin']).toBe(site);
    expect(response.headers['access-control-allow-methods']).toContain('POST');
  });

  it('names only the site, whoever asks', async () => {
    const response = await request(app.getHttpServer())
      .get('/portfolio/projects')
      .set('Origin', 'https://outro-site.exemplo.com')
      .expect(200);

    // The browser of the other site compares and blocks the answer.
    expect(response.headers['access-control-allow-origin']).toBe(site);
  });

  it('sends security headers and hides the framework', async () => {
    const response = await request(app.getHttpServer()).get('/').expect(200);

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});
