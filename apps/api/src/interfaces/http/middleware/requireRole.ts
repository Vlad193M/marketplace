import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { Role } from '../../../domain/entities/User.js';
import { ForbiddenError, UnauthorizedError } from '../../../domain/errors/index.js';

/** Guards a route so only users with the given role may proceed. Must run after
 * `authenticate`. */
export function requireRole(role: Role): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (req.user.role !== role) {
      return next(new ForbiddenError(`This action requires the ${role} role`));
    }
    next();
  };
}
