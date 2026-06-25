import express, { type Express } from 'express';
import cors from 'cors';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { buildContainer } from './container.js';
import { authenticate, errorHandler } from './middleware/index.js';
import { authRoutes } from './routes/authRoutes.js';
import { productRoutes } from './routes/productRoutes.js';
import { categoryRoutes } from './routes/categoryRoutes.js';
import { cartRoutes } from './routes/cartRoutes.js';
import { orderRoutes } from './routes/orderRoutes.js';

export interface AppConfig {
  prisma: PrismaClient;
  jwtSecret: string;
  /** Allowed CORS origin(s) for the web app. */
  corsOrigin: string | string[];
  /** Directory uploaded product images are written to and served from. */
  uploadsDir: string;
}

/**
 * Wires the Express application: CORS, JSON parsing, the feature routers, and —
 * always last — the central error handler. Takes its Prisma client as a
 * parameter so production and the integration tests can supply different
 * databases. Express 5 forwards rejected promises from async handlers to the
 * error handler automatically, so controllers need no try/catch.
 */
export function buildApp(config: AppConfig): Express {
  const container = buildContainer(config.prisma, config.jwtSecret, config.uploadsDir);
  const requireAuth = authenticate(container.tokenService, container.users);

  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Serve uploaded product images. Matches the `url` LocalDiskStorage returns
  // ("/uploads/<key>"). Static, immutable files: cache them aggressively.
  app.use('/uploads', express.static(config.uploadsDir, { immutable: true, maxAge: '7d' }));

  app.use('/auth', authRoutes(container));
  app.use('/products', productRoutes(container, requireAuth));
  app.use('/categories', categoryRoutes(container));
  app.use('/cart', cartRoutes(container, requireAuth));
  app.use('/orders', orderRoutes(container, requireAuth));

  // Must be registered last so it catches errors from every route above.
  app.use(errorHandler);

  return app;
}
