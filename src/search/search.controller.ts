import { Public } from '@nestjs/authentication';
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { AiAvailableGuard } from '../ai/ai-available.guard.js';
import { ApiError } from '../common/api-docs.js';
import {
  type SearchQuery,
  searchQuerySchema,
  type SearchResult,
  searchResultSchema,
} from './search.schemas.js';
import { SearchService } from './search.service.js';

@Public()
@Controller('portfolio')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  // Every search calls the model: a lower limit than the rest of the API.
  @Get('search')
  @UseGuards(AiAvailableGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOkResponse({ standardSchema: z.array(searchResultSchema) })
  @ApiError(
    400,
    'A busca precisa de 2 a 200 caracteres; o limite vai de 1 a 10',
  )
  @ApiError(429, 'Mais de 10 buscas no mesmo minuto (RNF03)')
  @ApiError(503, 'O modelo está desligado, parado ou lento (RN09)')
  search(
    @Query({ schema: searchQuerySchema }) query: SearchQuery,
  ): Promise<SearchResult[]> {
    return this.searchService.search(query.q, query.limit);
  }
}
