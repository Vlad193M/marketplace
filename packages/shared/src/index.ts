import { z } from 'zod';

/**
 * Placeholder schema kept from Phase 0 — still used by `web` to prove the
 * shared workspace package is linked. Safe to remove once the UI lands.
 */
export const pingSchema = z.object({
  message: z.string(),
});

export type Ping = z.infer<typeof pingSchema>;

// Input schemas + inferred types shared between the API (validation) and the
// web client (form validation / request typing). Single source of truth for
// the request contract.
export * from './schemas/auth.js';
export * from './schemas/product.js';
export * from './schemas/cart.js';

// Response DTO types — the shape of what the API returns. Shared so the web
// client never has to redefine the response contract.
export * from './types/dto.js';
