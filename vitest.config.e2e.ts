import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // The e2e files share one database: run them one at a time.
    fileParallelism: false,
    // The tests never depend on a real model, whatever the .env says.
    env: { AI_MODEL: 'fake' },
  },
});
