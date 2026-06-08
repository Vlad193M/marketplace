import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../../domain/errors/index.js';
import type { Role } from '../../domain/entities/User.js';

/** Claims carried by an access token. `sub` is the user id. */
export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

/** Signs and verifies stateless JWT access tokens (HS256). The secret and TTL
 * come from configuration; the interface layer issues a token from a logged-in
 * user and verifies it in the `authenticate` middleware. */
export class JwtTokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string = process.env.JWT_EXPIRES_IN ?? '1d',
  ) {
    if (!secret) {
      throw new Error('JWT secret is required');
    }
  }

  sign(payload: AccessTokenPayload): string {
    return jwt.sign(payload, this.secret, {
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  /** Verifies a token and returns its claims. Throws UnauthorizedError (→ 401)
   * for any invalid/expired token. */
  verify(token: string): AccessTokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret);
      if (
        typeof decoded !== 'object' ||
        decoded === null ||
        typeof decoded.sub !== 'string' ||
        typeof (decoded as { role?: unknown }).role !== 'string'
      ) {
        throw new UnauthorizedError('Invalid token');
      }
      return { sub: decoded.sub, role: (decoded as { role: Role }).role };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}
