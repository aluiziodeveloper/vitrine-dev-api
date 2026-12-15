// Usage, after npm run build, with the database and Ollama running:
//   node dist/scripts/job-match-flow.js [rounds] [job id ...]
// Runs the job match flow on the sample jobs (all, or the ones named),
// rounds times (default 3): the requirements, the fit and the summary.
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { JobMatchService } from '../job-match/job-match.service.js';
import { sampleJobs } from '../job-match/sample-jobs.js';

const [roundsArg, ...ids] = process.argv.slice(2);
const rounds = Number(roundsArg ?? 3);
if (!Number.isInteger(rounds) || rounds < 1) {
  console.error(
    'Usage: node dist/scripts/job-match-flow.js [rounds] [job id ...]',
  );
  process.exit(1);
}

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
const service = app.get(JobMatchService);
const jobs = sampleJobs.filter(
  (job) => ids.length === 0 || ids.includes(job.id),
);

for (const job of jobs) {
  for (let round = 1; round <= rounds; round++) {
    const started = performance.now();
    try {
      const result = await service.match(job.text);
      const seconds = ((performance.now() - started) / 1000).toFixed(1);
      const names = result.requirements.map(
        (r) => `${r.name}${r.projects.length > 0 ? ' (ok)' : ''}`,
      );
      console.log(`${job.id} #${round}: ${seconds} s, fit ${result.fit}`);
      console.log(`    requirements: ${names.join(', ')}`);
      console.log(`    summary: ${result.summary}`);
    } catch (error) {
      const seconds = ((performance.now() - started) / 1000).toFixed(1);
      const message = error instanceof Error ? error.message : String(error);
      console.log(`${job.id} #${round}: failed after ${seconds} s: ${message}`);
    }
  }
}
await app.close();
