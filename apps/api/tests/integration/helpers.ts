import 'dotenv/config';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import { createPrismaClient } from '../../src/infrastructure/prisma.js';
import type { PrismaClient } from '../../src/generated/prisma/client.js';
import { buildApp } from '../../src/interfaces/http/server.js';

const JWT_SECRET = 'integration-test-secret';

export interface TestContext {
  app: Express;
  prisma: PrismaClient;
  /** Temp directory uploaded files are written to during the test run. */
  uploadsDir: string;
}

/** Builds an app + Prisma client pointed at the test schema, writing any
 * uploaded files to a throwaway temp directory. */
export function createTestContext(): TestContext {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('TEST_DATABASE_URL is not set');
  }
  const prisma = createPrismaClient(url);
  const uploadsDir = mkdtempSync(path.join(tmpdir(), 'marketplace-uploads-'));
  const app = buildApp({ prisma, jwtSecret: JWT_SECRET, corsOrigin: '*', uploadsDir });
  return { app, prisma, uploadsDir };
}

/** Wipes all rows in FK-safe order so each test starts from a clean slate. */
export async function resetDb(prisma: PrismaClient): Promise<void> {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();
  await prisma.category.deleteMany();
}

/** Seeds a single category and returns its id (categories have no public
 * endpoint, so products in tests reference this one). */
export async function seedCategory(prisma: PrismaClient, name = 'Electronics'): Promise<string> {
  const category = await prisma.category.create({ data: { name } });
  return category.id;
}
