import { DomainError } from './DomainError.js';

/** No valid authentication was supplied (missing/expired/invalid token). Maps
 * to HTTP 401. */
export class UnauthorizedError extends DomainError {
  constructor(message = 'Authentication required') {
    super(message);
  }
}
