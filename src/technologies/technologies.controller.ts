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
import type { Response } from 'express';
import type { Technology } from '../generated/prisma/client.js';
import { TechnologiesService } from './technologies.service.js';
import {
  type CreateTechnologyDto,
  createTechnologySchema,
} from './technology.schemas.js';

@Controller('technologies')
export class TechnologiesController {
  constructor(private readonly technologiesService: TechnologiesService) {}

  @Get()
  findAll(): Promise<Technology[]> {
    return this.technologiesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Technology> {
    return this.technologiesService.findOne(id);
  }

  @Post()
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
