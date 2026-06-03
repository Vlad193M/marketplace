// Prisma 7 config. Unlike v6, the Prisma CLI no longer auto-loads .env,
// so we import dotenv here to expose DATABASE_URL to the datasource.
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    // Prisma 7 configures the `prisma db seed` command here (the package.json
    // `prisma.seed` field was removed). Run with: prisma db seed.
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
