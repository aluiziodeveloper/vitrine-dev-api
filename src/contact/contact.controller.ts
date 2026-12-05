import { Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { ApiError, ApiOwner } from '../common/api-docs.js';
import { type Page, pageSchema } from '../common/pagination.js';
import type { ContactMessage } from '../generated/prisma/client.js';
import {
  contactMessageSchema,
  type CreateContactMessageDto,
  createContactMessageSchema,
  type ListContactMessagesQuery,
  listContactMessagesQuerySchema,
} from './contact-message.schemas.js';
import { ContactService } from './contact.service.js';

@Controller('contact-messages')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post()
  @ApiCreatedResponse({ standardSchema: contactMessageSchema })
  @ApiError(400, 'O corpo não passou na validação')
  @ApiError(429, 'Mais de 5 mensagens no mesmo minuto (RNF03)')
  async create(
    @Body({ schema: createContactMessageSchema })
    input: CreateContactMessageDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ContactMessage> {
    const message = await this.contactService.create(input);
    response.location(`/contact-messages/${message.id}`);
    return message;
  }

  @Get()
  @ApiOwner()
  @ApiOkResponse({ standardSchema: pageSchema(contactMessageSchema) })
  findAll(
    @Query({ schema: listContactMessagesQuerySchema })
    query: ListContactMessagesQuery,
  ): Promise<Page<ContactMessage>> {
    return this.contactService.findAll(query);
  }

  @Get(':id')
  @ApiOwner()
  @ApiOkResponse({ standardSchema: contactMessageSchema })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<ContactMessage> {
    return this.contactService.findOne(id);
  }

  @Post(':id/archive')
  @ApiOwner()
  @ApiOkResponse({ standardSchema: contactMessageSchema })
  @HttpCode(HttpStatus.OK)
  archive(@Param('id', ParseUUIDPipe) id: string): Promise<ContactMessage> {
    return this.contactService.archive(id);
  }
}
