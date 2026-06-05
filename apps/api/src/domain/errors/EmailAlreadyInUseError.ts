import { DomainError } from './DomainError.js';

/** Registration attempted with an email that already exists. Maps to HTTP 409. */
export class EmailAlreadyInUseError extends DomainError {
  constructor(public readonly email: string) {
    super(`Email ${email} is already in use`);
  }
}
