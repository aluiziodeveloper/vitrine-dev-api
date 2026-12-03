import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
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

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ProjectsModule,
    TechnologiesModule,
    ContactModule,
    UsersModule,
    AuthenticationModule.forRoot({ globalGuard: false }),
  ],
  controllers: [AppController],
  providers: [
    AppService,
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
