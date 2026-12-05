import { Controller, Get } from '@nestjs/common';
import { type AiStatus, AiStatusService } from './ai-status.service.js';

@Controller('ai')
export class AiStatusController {
  constructor(private readonly aiStatusService: AiStatusService) {}

  @Get('status')
  status(): Promise<AiStatus> {
    return this.aiStatusService.check();
  }
}
