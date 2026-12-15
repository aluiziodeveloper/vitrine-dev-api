import 'dotenv/config';
import { defineConfig } from 'vitest/config';

// The evaluation measures the real model: it makes no sense with the fake one.
const model = process.env.AI_MODEL ?? 'fake';
if (model === 'fake' || model === 'off') {
  throw new Error(
    'The evaluation needs a real model: set AI_MODEL to a model in Ollama (see .env.example)',
  );
}

// Runs on the developer's machine, with Ollama, outside the CI (D43). It only reads the database.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/eval/**/*.eval-spec.ts'],
    // The default reporter hides the console of a passing test: the table is the result.
    reporters: ['verbose'],
    // 15 questions to a local model: minutes, not seconds.
    testTimeout: 15 * 60_000,
    hookTimeout: 60_000,
  },
});
