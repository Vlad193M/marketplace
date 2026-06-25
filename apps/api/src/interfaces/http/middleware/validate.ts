import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { ZodType } from 'zod';

// Express 5 exposes `req.query` as a read-only getter, so validated query data
// is attached here instead of being assigned back onto `req.query`. Controllers
// read the typed result via `req.validatedQuery`.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      validatedQuery?: unknown;
    }
  }
}

/** Validates (and normalizes) `req.body` against a Zod schema from
 * `@marketplace/shared`. On success `req.body` is replaced with the parsed,
 * default-applied data; on failure the ZodError is forwarded to the central
 * error handler (→ 400). */
export function validate(schema: ZodType): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(result.error);
    }
    req.body = result.data;
    next();
  };
}

/** Validates (and normalizes) `req.query` against a Zod schema. On success the
 * parsed, default-applied data is stored on `req.validatedQuery`; on failure the
 * ZodError is forwarded to the central error handler (→ 400). Kept separate from
 * `validate` because Express 5 forbids reassigning `req.query`. */
export function validateQuery(schema: ZodType): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(result.error);
    }
    req.validatedQuery = result.data;
    next();
  };
}

/** Copies named route params into `req.body` before validation, so a schema
 * that expects an id in the payload (e.g. updateCartItem) can validate a
 * `/items/:productId` route uniformly. */
export function injectParams(...keys: string[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    for (const key of keys) {
      body[key] = req.params[key];
    }
    req.body = body;
    next();
  };
}
