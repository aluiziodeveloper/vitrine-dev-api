import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import type { Env } from './config/env.js';
import { createOpenApiDocument } from './openapi.js';

/** What the app needs beyond the modules; main.ts and the tests call it. */
export function setupApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  // Behind a proxy, the visitor's IP comes in X-Forwarded-For: the Throttler
  // counts each visitor apart, and not everyone as the proxy.
  app.set('trust proxy', config.get('TRUST_PROXY', { infer: true }));
  app.use(helmet());
  app.enableCors({
    origin: config.get('CORS_ORIGIN', { infer: true }),
    // The headers the site's JavaScript may read; the browser hides the others.
    exposedHeaders: ['Location', 'Retry-After', 'X-Request-Id'],
  });
  SwaggerModule.setup('docs', app, createOpenApiDocument(app), {
    // The token typed in Authorize survives a reload of the page.
    swaggerOptions: { persistAuthorization: true },
  });
}
