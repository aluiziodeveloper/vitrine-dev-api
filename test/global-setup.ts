import { execSync } from 'node:child_process';

/** Runs once, before the e2e files: creates the test database if needed and applies the migrations. */
export default function setup(): void {
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL },
    stdio: 'inherit',
  });
}
