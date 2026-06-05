import { DomainError } from './DomainError.js';

/** A domain invariant was violated (e.g. non-positive price, negative stock,
 * non-positive quantity). Maps to HTTP 400 in Phase 3. */
export class ValidationError extends DomainError {}
