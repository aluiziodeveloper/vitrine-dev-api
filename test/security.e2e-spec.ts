import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { App } from 'supertest/types.js';
import type { Env } from './../src/config/env.js';
import { createE2eApp } from './e2e-app.js';

describe('Security (e2e)', () => {
  let app: INestApplication<App>;
  let site: string;

  beforeEach(async () => {
    app = await createE2eApp();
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

  it('lets the site read the headers it needs from an answer', async () => {
    const response = await request(app.getHttpServer())
      .get('/portfolio/projects')
      .set('Origin', site)
      .expect(200);

    // Without this, the browser hides them from the site's JavaScript.
    expect(response.headers['access-control-expose-headers']).toBe(
      'Location,Retry-After,X-Request-Id',
    );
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
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('counts each visitor apart behind the proxy', async () => {
    const wrong = { email: 'dono@exemplo.com', password: 'uma senha errada' };
    const signIn = (ip: string) =>
      request(app.getHttpServer())
        .post('/auth/sign-in')
        .set('X-Forwarded-For', ip)
        .send(wrong);

    for (let attempt = 1; attempt <= 5; attempt++) {
      await signIn('203.0.113.10').expect(401);
    }
    await signIn('203.0.113.10').expect(429);

    // Another visitor, behind the same proxy, still has its five tries.
    await signIn('203.0.113.20').expect(401);
  });
});
