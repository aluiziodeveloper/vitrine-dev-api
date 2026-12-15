import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { SearchModule } from '../search/search.module.js';
import { JobMatchAgent } from './job-match-agent.js';
import { JobMatchController } from './job-match.controller.js';
import { JobMatchService } from './job-match.service.js';

@Module({
  imports: [PrismaModule, SearchModule],
  controllers: [JobMatchController],
  providers: [JobMatchAgent, JobMatchService],
  exports: [JobMatchAgent],
})
export class JobMatchModule {}
