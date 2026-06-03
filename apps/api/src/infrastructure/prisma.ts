// Shared PrismaClient instance.
// Prisma 7 requires a driver adapter; we use the node-postgres adapter.
// No repository pattern yet (Phase 1) — this client only powers the seed for now.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

const adapter = new PrismaPg({ connectionString });

export const prisma = new PrismaClient({ adapter });
