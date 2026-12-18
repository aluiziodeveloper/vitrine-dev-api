import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { setupApp } from './../src/setup-app.js';

/**
 * The app of the e2e tests, built like main.ts builds it: same modules, same setupApp.
 * A test that needs a different piece (a guard, a provider) swaps it in `adjust`.
 */
export async function createE2eApp(
  adjust: (builder: TestingModuleBuilder) => TestingModuleBuilder = (b) => b,
): Promise<INestApplication<App>> {
  const moduleFixture = await adjust(
    Test.createTestingModule({ imports: [AppModule] }),
  ).compile();

  const app = moduleFixture.createNestApplication<NestExpressApplication>();
  setupApp(app);
  await app.init();
  return app;
}
