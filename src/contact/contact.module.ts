import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ContactController } from './contact.controller.js';
import { ContactService } from './contact.service.js';
import { ContactTriageService } from './contact-triage.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [ContactController],
  providers: [ContactService, ContactTriageService],
})
export class ContactModule {}
