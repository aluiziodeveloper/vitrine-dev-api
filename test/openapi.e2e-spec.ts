import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { errorResponseSchema } from './../src/common/error-response.schemas.js';
import { setupApp } from './../src/setup-app.js';

describe('OpenAPI (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('serves the documentation page at /docs', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs')
      .expect(200);

    expect(response.headers['content-type']).toContain('text/html');
  });

  it('lists the routes in the document', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    expect(response.body.info.title).toBe('Vitrine Dev API');
    expect(Object.keys(response.body.paths)).toEqual(
      expect.arrayContaining([
        '/projects',
        '/contact-messages',
        '/auth/sign-in',
      ]),
    );
  });

  it('reads the body of a route from its Zod schema', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    const body =
      response.body.paths['/projects'].post.requestBody.content[
        'application/json'
      ].schema;
    expect(body.required).toEqual(['title']);
    expect(body.properties.title).toMatchObject({ maxLength: 100 });
  });

  it('describes the answer of a route with a named schema', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    const ok = response.body.paths['/projects/{id}'].get.responses['200'];
    expect(ok.content['application/json'].schema).toEqual({
      $ref: '#/components/schemas/Project',
    });
    expect(Object.keys(response.body.components.schemas)).toEqual(
      expect.arrayContaining(['Project', 'Technology', 'ContactMessage']),
    );
  });

  it('asks for the token on every route of the owner', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    const open: string[] = [];
    for (const [path, item] of Object.entries(response.body.paths)) {
      for (const [method, operation] of Object.entries(
        item as Record<string, { security?: unknown }>,
      )) {
        if (!operation.security) {
          open.push(`${method.toUpperCase()} ${path}`);
        }
      }
    }
    expect(open.sort()).toEqual([
      'GET /',
      'GET /portfolio/projects',
      'GET /portfolio/projects/{slug}',
      'POST /auth/sign-in',
      'POST /contact-messages',
    ]);
  });

  it('answers an error with the documented body', async () => {
    const response = await request(app.getHttpServer())
      .get('/projects')
      .expect(401);

    expect(() => errorResponseSchema.parse(response.body)).not.toThrow();
  });
});
