// Usage, after npm run build, with the database and Ollama running:
//   node dist/scripts/job-match-agent.js [rounds]
// Runs the free agent on every sample job, rounds times (default 3), and
// prints what it did: tools, steps, time, evidence and score.
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { JobMatchAgent } from '../job-match/job-match-agent.js';
import { sampleJobs } from '../job-match/sample-jobs.js';

const rounds = Number(process.argv[2] ?? 3);
if (!Number.isInteger(rounds) || rounds < 1) {
  console.error('Usage: node dist/scripts/job-match-agent.js [rounds]');
  process.exit(1);
}

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
const agent = app.get(JobMatchAgent);

for (const job of sampleJobs) {
  for (let round = 1; round <= rounds; round++) {
    const started = performance.now();
    try {
      const run = await agent.analyze(job.text);
      const seconds = ((performance.now() - started) / 1000).toFixed(1);
      // Evidence counts only if a tool returned that slug.
      const valid = run.match.evidence.filter((item) =>
        run.returnedSlugs.includes(item.slug),
      );
      console.log(
        `${job.id} #${round}: ${seconds} s, ${run.steps} steps, ` +
          `${run.toolCalls.length} tool calls, ` +
          `evidence ${valid.length}/${run.match.evidence.length} valid, fit ${run.match.fit}`,
      );
      for (const item of run.match.evidence) {
        const mark = run.returnedSlugs.includes(item.slug) ? 'ok' : 'INVALID';
        console.log(`    ${mark} ${item.requirement} -> ${item.slug}`);
      }
      console.log(`    summary: ${run.match.summary}`);
    } catch (error) {
      const seconds = ((performance.now() - started) / 1000).toFixed(1);
      const message = error instanceof Error ? error.message : String(error);
      console.log(`${job.id} #${round}: failed after ${seconds} s: ${message}`);
    }
  }
}
await app.close();
