// Production bootstrap: load env, build the app against the process-wide Prisma
// client, and start listening.
import 'dotenv/config';
import { prisma } from './infrastructure/prisma.js';
import { buildApp } from './interfaces/http/server.js';

const port = Number(process.env.PORT ?? 3000);

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('JWT_SECRET is not set');
}

const corsOrigin = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

const app = buildApp({ prisma, jwtSecret, corsOrigin });

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
