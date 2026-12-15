import 'dotenv/config';
import { defineConfig } from 'vitest/config';

// The e2e tests erase the tables: they run on a database of their own.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl || testDatabaseUrl === process.env.DATABASE_URL) {
  throw new Error(
    'Set TEST_DATABASE_URL to a database only for the tests (see .env.example)',
  );
}

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // The e2e files share one database: run them one at a time.
    fileParallelism: false,
    // Brings the test database up to date before the first file.
    globalSetup: './test/global-setup.ts',
    // The tests never depend on a real model, whatever the .env says, and
    // run behind one proxy, as in production.
    env: { AI_MODEL: 'fake', DATABASE_URL: testDatabaseUrl, TRUST_PROXY: '1' },
  },
});
