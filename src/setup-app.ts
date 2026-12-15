import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import type { Env } from './config/env.js';
import { createOpenApiDocument } from './openapi.js';

/** What the app needs beyond the modules; main.ts and the tests call it. */
export function setupApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  app.use(helmet());
  app.enableCors({ origin: config.get('CORS_ORIGIN', { infer: true }) });
  SwaggerModule.setup('docs', app, createOpenApiDocument(app), {
    // The token typed in Authorize survives a reload of the page.
    swaggerOptions: { persistAuthorization: true },
  });
}
