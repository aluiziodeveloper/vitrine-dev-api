import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../src/app.module.js';
import type { PortfolioAnswer } from '../../src/assistant/assistant.schemas.js';
import { AssistantService } from '../../src/assistant/assistant.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { type AssistantCase, assistantCases } from './assistant-cases.js';

// The minimum, from the measurements of qwen3:4b-instruct before the course:
// 11 of the 12 questions with an answer cite the expected projects; the 3 without an answer are refused.
const MIN_ANSWERED = 11;
const MIN_REFUSED = 3;

interface Row {
  id: string;
  expected: string;
  got: string;
  ok: boolean;
  ms: number;
}

// Right: a question with an answer cites at least one expected project, and no other
// (citing too much is also wrong); a question without an answer is refused.
function isRight(testCase: AssistantCase, answer: PortfolioAnswer): boolean {
  if (testCase.expected.length === 0) {
    return !answer.answerable;
  }
  const slugs = answer.citations.map((c) => c.slug);
  return (
    slugs.some((slug) => testCase.expected.includes(slug)) &&
    slugs.every((slug) => testCase.expected.includes(slug))
  );
}

describe('Portfolio assistant (evaluation, real model)', () => {
  let app: INestApplicationContext;

  beforeAll(async () => {
    app = await NestFactory.createApplicationContext(AppModule, {
      logger: ['error', 'warn'],
    });
    const [{ count }] = await app.get(PrismaService).$queryRaw<
      { count: number }[]
    >`SELECT count(*)::int AS count FROM projects WHERE published AND embedding IS NOT NULL`;
    if (count === 0) {
      throw new Error(
        'No published project has a vector: run "npx prisma db seed" and POST /projects/reindex',
      );
    }
  });

  afterAll(async () => {
    await app?.close();
  });

  it('answers the reference questions', async () => {
    const assistant = app.get(AssistantService);
    const rows: Row[] = [];
    // One at a time: the measured time is the one of a single question.
    for (const testCase of assistantCases) {
      const start = performance.now();
      const answer = await assistant.answer(testCase.question);
      rows.push({
        id: testCase.id,
        expected: testCase.expected.join(', ') || '(recusa)',
        got: answer.citations.map((c) => c.slug).join(', ') || '(recusa)',
        ok: isRight(testCase, answer),
        ms: Math.round(performance.now() - start),
      });
    }
    console.table(rows);

    const answered = rows.filter((r) => r.id.startsWith('q'));
    const refused = rows.filter((r) => r.id.startsWith('n'));
    const right = (list: Row[]) => list.filter((r) => r.ok).length;
    console.log(
      `Com resposta: ${right(answered)}/${answered.length}. Sem resposta, recusadas: ${right(refused)}/${refused.length}.`,
    );
    expect(right(answered)).toBeGreaterThanOrEqual(MIN_ANSWERED);
    expect(right(refused)).toBeGreaterThanOrEqual(MIN_REFUSED);
  });
});
