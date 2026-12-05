import { Controller, Get, UseGuards } from '@nestjs/common';
import { AiAvailableGuard } from './ai-available.guard.js';
import { type AiStatus, AiStatusService } from './ai-status.service.js';

@Controller('ai')
@UseGuards(AiAvailableGuard)
export class AiStatusController {
  constructor(private readonly aiStatusService: AiStatusService) {}

  @Get('status')
  status(): Promise<AiStatus> {
    return this.aiStatusService.check();
  }
}
