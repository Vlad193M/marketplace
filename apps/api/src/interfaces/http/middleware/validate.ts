import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { ZodType } from 'zod';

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
