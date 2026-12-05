import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import type { Response } from 'express';
import { z } from 'zod';
import { ApiError, ApiOwner } from '../common/api-docs.js';
import type { Technology } from '../generated/prisma/client.js';
import { TechnologiesService } from './technologies.service.js';
import {
  type CreateTechnologyDto,
  createTechnologySchema,
  technologySchema,
} from './technology.schemas.js';

@Controller('technologies')
@ApiOwner()
export class TechnologiesController {
  constructor(private readonly technologiesService: TechnologiesService) {}

  @Get()
  @ApiOkResponse({ standardSchema: z.array(technologySchema) })
  findAll(): Promise<Technology[]> {
    return this.technologiesService.findAll();
  }

  @Get(':id')
  @ApiOkResponse({ standardSchema: technologySchema })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Technology> {
    return this.technologiesService.findOne(id);
  }

  @Post()
  @ApiCreatedResponse({ standardSchema: technologySchema })
  @ApiError(409, 'Já existe uma tecnologia com esse nome (RN04)')
  async create(
    @Body({ schema: createTechnologySchema }) input: CreateTechnologyDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Technology> {
    const technology = await this.technologiesService.create(input);
    response.location(`/technologies/${technology.id}`);
    return technology;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.technologiesService.remove(id);
  }
}
