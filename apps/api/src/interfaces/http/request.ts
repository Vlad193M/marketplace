import type { Request } from 'express';
import { User } from '../../domain/entities/User.js';
import { UnauthorizedError } from '../../domain/errors/index.js';

// Augment Express' Request with the authenticated user attached by the
// `authenticate` middleware. Declaration merging keeps `req.user` typed.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

/** Returns the authenticated user, or throws 401 if the route was reached
 * without `authenticate`. Lets controllers treat `req.user` as present. */
export function requireUser(req: Request): User {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user;
}
