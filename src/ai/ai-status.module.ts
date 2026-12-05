import { Module } from '@nestjs/common';
import { AiStatusService } from './ai-status.service.js';
import { AiStatusController } from './ai-status.controller.js';

@Module({
  providers: [AiStatusService],
  controllers: [AiStatusController],
})
export class AiStatusModule {}
