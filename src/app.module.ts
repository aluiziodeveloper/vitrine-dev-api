import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { AiModule } from '@nestjs/ai';
import { FakeModel } from '@nestjs/ai/testing';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { validateEnv } from './config/env.js';
import { ProjectsModule } from './projects/projects.module.js';
import { TechnologiesModule } from './technologies/technologies.module.js';
import { ContactModule } from './contact/contact.module.js';
import { ErrorResponseFilter } from './common/error-response.filter.js';
import { ResponseTimeInterceptor } from './common/response-time.interceptor.js';
import { RequestIdMiddleware } from './common/request-id.middleware.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AiStatusModule } from './ai/ai-status.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 100 }],
      errorMessage: 'Too many requests, try again later',
    }),
    // For now, a fake model that answers every call with "ok".
    AiModule.forRoot({
      isGlobal: true,
      models: { default: new FakeModel(() => 'ok') },
    }),
    ProjectsModule,
    TechnologiesModule,
    ContactModule,
    UsersModule,
    AuthModule,
    AiStatusModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_FILTER, useClass: ErrorResponseFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseTimeInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
