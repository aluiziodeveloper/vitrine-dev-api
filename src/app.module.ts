import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ProjectsController } from './projects/projects.controller.js';

@Module({
  imports: [],
  controllers: [AppController, ProjectsController],
  providers: [AppService],
})
export class AppModule {}
