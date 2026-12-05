import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { ApiError, ApiOwner } from '../common/api-docs.js';
import { AiAvailableGuard } from './ai-available.guard.js';
import { type AiStatus, aiStatusSchema } from './ai-status.schemas.js';
import { AiStatusService } from './ai-status.service.js';

@Controller('ai')
@ApiOwner()
@UseGuards(AiAvailableGuard)
export class AiStatusController {
  constructor(private readonly aiStatusService: AiStatusService) {}

  @Get('status')
  @ApiOkResponse({ standardSchema: aiStatusSchema })
  @ApiError(503, 'O modelo está desligado, parado ou lento (RN09)')
  status(): Promise<AiStatus> {
    return this.aiStatusService.check();
  }
}
