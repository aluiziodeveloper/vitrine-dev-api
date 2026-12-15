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
  type AskQuestionDto,
  askQuestionSchema,
  type PortfolioAnswer,
  portfolioAnswerSchema,
} from './assistant.schemas.js';
import { AssistantService } from './assistant.service.js';

@Public()
@Controller('portfolio')
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  // A question asks the search and the bigger model: the lowest limit of the API.
  @Post('questions')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AiAvailableGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOkResponse({ standardSchema: portfolioAnswerSchema })
  @ApiError(400, 'A pergunta precisa de 3 a 300 caracteres')
  @ApiError(429, 'Mais de 5 perguntas no mesmo minuto (RNF03)')
  @ApiError(502, 'O modelo respondeu fora do formato (RN10)')
  @ApiError(503, 'O modelo está desligado, parado ou lento (RN09)')
  ask(
    @Body({ schema: askQuestionSchema }) input: AskQuestionDto,
  ): Promise<PortfolioAnswer> {
    return this.assistantService.answer(input.question);
  }
}
