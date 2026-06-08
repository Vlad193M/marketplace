import { DomainError } from './DomainError.js';

/** Login failed: the email/password pair did not match. Maps to HTTP 401. The
 * message is deliberately generic so it does not reveal whether the email
 * exists. */
export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('Invalid email or password');
  }
}
