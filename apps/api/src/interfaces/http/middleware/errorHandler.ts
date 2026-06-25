import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import {
  ValidationError,
  ForbiddenError,
  EmptyCartError,
  OutOfStockError,
  ProductNotFoundError,
  ProductImageNotFoundError,
  FileTooLargeError,
  TooManyImagesError,
  EmailAlreadyInUseError,
  InvalidCredentialsError,
  UnauthorizedError,
} from '../../../domain/errors/index.js';

/**
 * Single place where domain errors become HTTP status codes:
 *   ValidationError / ZodError                       -> 400
 *   UnauthorizedError / InvalidCredentialsError      -> 401
 *   ForbiddenError                                   -> 403
 *   ProductNotFoundError / ProductImageNotFoundError -> 404
 *   OutOfStockError / EmptyCartError /
 *     EmailAlreadyInUseError / TooManyImagesError    -> 409
 *   FileTooLargeError                                -> 413
 *   anything else                                    -> 500
 */
function statusFor(error: unknown): number {
  if (error instanceof ValidationError) return 400;
  if (error instanceof UnauthorizedError || error instanceof InvalidCredentialsError) return 401;
  if (error instanceof ForbiddenError) return 403;
  if (error instanceof ProductNotFoundError || error instanceof ProductImageNotFoundError) {
    return 404;
  }
  if (
    error instanceof OutOfStockError ||
    error instanceof EmptyCartError ||
    error instanceof EmailAlreadyInUseError ||
    error instanceof TooManyImagesError
  ) {
    return 409;
  }
  if (error instanceof FileTooLargeError) return 413;
  return 500;
}

// Express identifies an error handler by its four-arity signature, so `next`
// must stay in the list even though it is unused.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: 'ValidationError',
      message: 'Invalid request payload',
      details: error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  const status = statusFor(error);
  if (status >= 500) {
    // Unexpected — log the real error but never leak internals to the client.
    console.error(error);
  }
  const name = error instanceof Error ? error.name : 'Error';
  const message =
    status >= 500 ? 'Internal server error' : error instanceof Error ? error.message : 'Error';

  res.status(status).json({ error: name, message });
}
