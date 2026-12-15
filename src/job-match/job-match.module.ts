import { Module } from '@nestjs/common';
import { SearchModule } from '../search/search.module.js';
import { JobMatchAgent } from './job-match-agent.js';

@Module({
  imports: [SearchModule],
  providers: [JobMatchAgent],
  exports: [JobMatchAgent],
})
export class JobMatchModule {}
