// PrismaClient construction. Prisma 7 requires a driver adapter; we use the
// node-postgres adapter. Prisma is confined to the infrastructure layer.
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../generated/prisma/client.js';

/**
 * A handle the repositories can run against: either the long-lived
 * PrismaClient or a transaction-scoped client (`Prisma.TransactionClient`)
 * handed out by `prisma.$transaction`. Both expose the same model delegates,
 * so a repository written against this type works inside or outside a
 * transaction unchanged — that is what makes the checkout unit-of-work
 * (see infrastructure/transaction/PrismaCheckout) drop-in.
 */
export type PrismaClientLike = PrismaClient | Prisma.TransactionClient;

/** Builds a PrismaClient bound to a specific connection string. */
export function createPrismaClient(connectionString: string): PrismaClient {
  // The pg driver adapter does not read the `?schema=` part of the URL (only
  // the Prisma CLI does), so we parse it out and pass it to PrismaPg, which
  // sets the connection's search_path. Without this every client would talk to
  // `public`, and the integration tests (schema=test) would run against the dev
  // data and wipe the seed.
  const schema = new URL(connectionString).searchParams.get('schema') ?? undefined;
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }, schema ? { schema } : undefined),
  });
}

/** Process-wide client, configured from DATABASE_URL. Used by the seed and the
 * production server entrypoint. Tests build their own client against the test
 * schema instead. */
export const prisma: PrismaClient = (() => {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }
  return createPrismaClient(connectionString);
})();
