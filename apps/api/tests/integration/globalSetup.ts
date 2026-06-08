import 'dotenv/config';
import { execSync } from 'node:child_process';

/**
 * Runs once before the integration tests: pushes the Prisma schema to the
 * dedicated TEST_DATABASE_URL (a separate `test` schema in the same Postgres
 * instance, kept apart from the dev `public` schema). `db push` is additive and
 * idempotent, so re-runs are safe. Per-test data isolation is handled by
 * resetDb() in the test files.
 */
export default function setup(): void {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      'TEST_DATABASE_URL is not set. Copy apps/api/.env.example to apps/api/.env (see the Tests section).',
    );
  }

  execSync('pnpm exec prisma db push', {
    cwd: process.cwd(),
    // Point the Prisma CLI at the test schema. dotenv (loaded by prisma.config)
    // will not override an env var we set explicitly here.
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'inherit',
  });
}
