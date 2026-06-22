import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execSync } from 'node:child_process';
import { createPrismaClient } from '../../src/infrastructure/prisma.js';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { resetDb } from './helpers.js';

/**
 * Regression guard for the schema-isolation bug fixed in e363b2d.
 *
 * The @prisma/adapter-pg driver adapter ignored the connection URL's `?schema=`
 * parameter, so a client built from TEST_DATABASE_URL (schema=test) actually
 * talked to `public`. As a result the integration teardown (resetDb) wiped the
 * dev seed in `public`. This test seeds rows in the dev (public) schema, runs
 * the test-schema reset, and asserts the dev rows are left untouched.
 *
 * Rows are namespaced with a marker so we only ever create and remove our own,
 * and the dev schema is provisioned here the same way globalSetup provisions the
 * test schema, so the test is self-contained even when only `pnpm db:up` was run.
 */
const MARKER = '__schema_isolation_guard__';
const SEEDED_ROWS = 3;

function schemaOf(url: string): string {
  return new URL(url).searchParams.get('schema') ?? 'public';
}

describe('schema isolation (regression for e363b2d)', () => {
  let devPrisma: PrismaClient; // DATABASE_URL -> dev (public) schema
  let testPrisma: PrismaClient; // TEST_DATABASE_URL -> test schema

  beforeAll(() => {
    const devUrl = process.env.DATABASE_URL;
    const testUrl = process.env.TEST_DATABASE_URL;
    if (!devUrl) throw new Error('DATABASE_URL is not set');
    if (!testUrl) throw new Error('TEST_DATABASE_URL is not set');
    // The guarantee only means something if the two clients target different
    // schemas to begin with.
    expect(schemaOf(devUrl)).not.toBe(schemaOf(testUrl));

    // globalSetup only provisions the test schema; make sure the dev schema
    // exists too. `db push` is additive and idempotent, so this is safe to run
    // against a real dev database (it no-ops when already in sync).
    execSync('pnpm exec prisma db push', {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_URL: devUrl },
      stdio: 'ignore',
    });

    devPrisma = createPrismaClient(devUrl);
    testPrisma = createPrismaClient(testUrl);
  });

  afterAll(async () => {
    // Leave the dev schema exactly as we found it.
    if (devPrisma) {
      await devPrisma.category.deleteMany({ where: { name: { startsWith: MARKER } } });
      await devPrisma.$disconnect();
    }
    if (testPrisma) {
      await testPrisma.$disconnect();
    }
  });

  it('test teardown clears the test schema but leaves the dev schema untouched', async () => {
    const markerFilter = { where: { name: { startsWith: MARKER } } };

    // Arrange: seed N marker rows in the dev (public) schema.
    await devPrisma.category.deleteMany(markerFilter);
    for (let i = 0; i < SEEDED_ROWS; i++) {
      await devPrisma.category.create({ data: { name: `${MARKER}${i}` } });
    }
    expect(await devPrisma.category.count(markerFilter)).toBe(SEEDED_ROWS);

    // And put a row in the test schema, so we can prove the reset hits it.
    await testPrisma.category.create({ data: { name: `${MARKER}test-only` } });
    expect(await testPrisma.category.count()).toBeGreaterThan(0);

    // Act: run the integration teardown against the TEST client.
    await resetDb(testPrisma);

    // Assert: the test schema was emptied, while every dev row survives.
    expect(await testPrisma.category.count()).toBe(0);
    expect(await devPrisma.category.count(markerFilter)).toBe(SEEDED_ROWS);
  });
});
