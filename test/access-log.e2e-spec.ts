import { INestApplication, Logger } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createE2eApp } from './e2e-app.js';

// One log line per response, whoever answered it: the route, a guard, the router.
describe('Access log (e2e)', () => {
  let app: INestApplication<App>;
  let lines: string[];

  beforeEach(async () => {
    app = await createE2eApp();
    lines = [];
    vi.spyOn(Logger.prototype, 'log').mockImplementation((message) => {
      lines.push(String(message));
    });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await app.close();
  });

  it('logs a request the authentication guard refused', async () => {
    await request(app.getHttpServer()).get('/projects').expect(401);

    expect(lines).toContainEqual(
      expect.stringMatching(/^GET \/projects 401 \d+ms route=\/projects id=/),
    );
  });

  it('logs a request the rate limit refused', async () => {
    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer())
        .post('/auth/sign-in')
        .send({ email: 'ninguem@exemplo.com', password: 'senha-errada-123' });
    }
    await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email: 'ninguem@exemplo.com', password: 'senha-errada-123' })
      .expect(429);

    expect(lines).toContainEqual(
      expect.stringMatching(
        /^POST \/auth\/sign-in 429 \d+ms route=\/auth\/sign-in id=/,
      ),
    );
  });

  it('logs an unknown route, with no route to name', async () => {
    await request(app.getHttpServer())
      .get('/nao-existe')
      .set('X-Request-Id', 'pedido-123')
      .expect(404);

    expect(lines).toContainEqual(
      expect.stringMatching(
        /^GET \/nao-existe 404 \d+ms route=- id=pedido-123$/,
      ),
    );
  });

  it('names the route pattern, not the url with the id', async () => {
    await request(app.getHttpServer())
      .get('/portfolio/projects/nao-existe')
      .expect(404);

    expect(lines).toContainEqual(
      expect.stringMatching(
        /^GET \/portfolio\/projects\/nao-existe 404 \d+ms route=\/portfolio\/projects\/:slug id=/,
      ),
    );
  });
});
