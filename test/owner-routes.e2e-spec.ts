import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { errorResponseSchema } from './../src/common/error-response.schemas.js';
import { createE2eApp } from './e2e-app.js';

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

// Any UUID: the guard answers before the route looks for the record.
const SOME_ID = '00000000-0000-4000-8000-000000000000';

describe('Owner routes (e2e)', () => {
  let app: INestApplication<App>;
  let ownerRoutes: [Method, string][];

  beforeAll(async () => {
    // The list comes from the OpenAPI document: a new route of the owner is
    // tested here without anyone remembering to add it.
    const docs = await createE2eApp();
    const response = await request(docs.getHttpServer()).get('/docs-json');
    await docs.close();
    ownerRoutes = [];
    for (const [path, item] of Object.entries(
      response.body.paths as Record<
        string,
        Record<string, { security?: unknown }>
      >,
    )) {
      for (const [method, operation] of Object.entries(item)) {
        if (operation.security) {
          ownerRoutes.push([
            method as Method,
            path.replace(/\{[^}]+\}/g, SOME_ID),
          ]);
        }
      }
    }
  });

  beforeEach(async () => {
    app = await createE2eApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('finds every route of the owner in the document', () => {
    expect(ownerRoutes).toHaveLength(21);
  });

  it('refuses every route of the owner without a token, with the documented body', async () => {
    const refused: string[] = [];
    for (const [method, path] of ownerRoutes) {
      const response = await request(app.getHttpServer())[method](path);
      errorResponseSchema.parse(response.body);
      refused.push(`${response.status} ${method.toUpperCase()} ${path}`);
    }

    expect(refused).toEqual(
      ownerRoutes.map(
        ([method, path]) => `401 ${method.toUpperCase()} ${path}`,
      ),
    );
  });
});
