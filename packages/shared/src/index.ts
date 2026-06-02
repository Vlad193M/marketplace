import { z } from 'zod';

/**
 * Placeholder schema for Phase 0 — used only to verify that the shared
 * workspace package is correctly linked into both `api` and `web`.
 * Real domain schemas (register, createProduct, addToCart, ...) arrive in Phase 2.
 */
export const pingSchema = z.object({
  message: z.string(),
});

export type Ping = z.infer<typeof pingSchema>;
