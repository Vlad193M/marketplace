import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { UnauthorizedError } from '../../../domain/errors/index.js';
import type { IUserRepository } from '../../../application/ports/index.js';
import type { JwtTokenService } from '../../../infrastructure/auth/index.js';

/** Verifies the `Authorization: Bearer <token>` header, loads the user it
 * refers to, and attaches it to `req.user`. Any failure becomes a 401 via the
 * central error handler. */
export function authenticate(
  tokenService: JwtTokenService,
  users: IUserRepository,
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization;
      if (!header?.startsWith('Bearer ')) {
        throw new UnauthorizedError('Missing bearer token');
      }
      const token = header.slice('Bearer '.length).trim();
      const payload = tokenService.verify(token);
      const user = await users.findById(payload.sub);
      if (!user) {
        throw new UnauthorizedError('User no longer exists');
      }
      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  };
}
