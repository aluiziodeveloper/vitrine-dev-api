import { Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AiAvailableGuard } from '../ai/ai-available.guard.js';
import { ApiError } from '../common/api-docs.js';
import {
  type JobMatch,
  type JobMatchRequest,
  jobMatchRequestSchema,
  jobMatchSchema,
} from './job-match.schemas.js';
import { JobMatchService } from './job-match.service.js';

@Public()
@Controller('portfolio')
export class JobMatchController {
  constructor(private readonly jobMatchService: JobMatchService) {}

  // One model call per sentence (up to 30), one search per requirement (up to 20)
  // and the summary: 3 jobs per minute.
  @Post('job-match')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AiAvailableGuard)
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOkResponse({ standardSchema: jobMatchSchema })
  @ApiError(
    400,
    'A descrição da vaga precisa de 50 a 4.000 caracteres e até 30 frases',
  )
  @ApiError(
    422,
    'Nenhum requisito encontrado, ou mais de 20, na descrição da vaga',
  )
  @ApiError(429, 'Mais de 3 vagas no mesmo minuto (RNF03)')
  @ApiError(502, 'O modelo respondeu fora do formato (RN10)')
  @ApiError(503, 'O modelo está desligado, parado ou lento (RN09)')
  match(
    @Body({ schema: jobMatchRequestSchema }) input: JobMatchRequest,
  ): Promise<JobMatch> {
    return this.jobMatchService.match(input.description);
  }
}
