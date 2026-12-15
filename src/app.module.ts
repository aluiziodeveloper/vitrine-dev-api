import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { AiModule } from '@nestjs/ai';
import { Public } from '@nestjs/authentication';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { McpModule } from '@nestjs/mcp';
import { ApiExcludeController } from '@nestjs/swagger';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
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
import { AssistantModule } from './assistant/assistant.module.js';
import { JobMatchModule } from './job-match/job-match.module.js';
import { HealthModule } from './health/health.module.js';
import { createAiOptions } from './ai/ai-options.js';
import { HttpThrottlerGuard } from './common/http-throttler.guard.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 100 }],
      errorMessage: 'Too many requests, try again later',
    }),
    EventEmitterModule.forRoot(),
    AiModule.forRootAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: createAiOptions,
    }),
    ProjectsModule,
    TechnologiesModule,
    ContactModule,
    UsersModule,
    AuthModule,
    AiStatusModule,
    AssistantModule,
    JobMatchModule,
    HealthModule,
    // The portfolio tools for MCP clients, at POST /mcp and over stdio.
    // Public: the tools read only what the public routes already show.
    McpModule.forRoot({
      name: 'vitrine-dev',
      version: '1.0.0',
      instructions:
        'Read-only tools over the published projects of a developer portfolio.',
      // Out of the OpenAPI document: the endpoint speaks MCP, not REST.
      decorators: [Public(), ApiExcludeController()],
    }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: HttpThrottlerGuard },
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
