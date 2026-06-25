// Production bootstrap: load env, build the app against the process-wide Prisma
// client, and start listening.
import 'dotenv/config';
import path from 'node:path';
import { prisma } from './infrastructure/prisma.js';
import { buildApp } from './interfaces/http/server.js';

const port = Number(process.env.PORT ?? 3000);

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('JWT_SECRET is not set');
}

const corsOrigin = (process.env.CORS_ORIGIN ?? 'http://localhost:5175')
  .split(',')
  .map((origin) => origin.trim());

// Where uploaded product images live. Defaults to ./uploads relative to the
// API's working directory; in Docker this path is backed by a named volume.
const uploadsDir = path.resolve(process.env.UPLOADS_DIR ?? 'uploads');

const app = buildApp({ prisma, jwtSecret, corsOrigin, uploadsDir });

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
