import { DomainError } from './DomainError.js';

/** The actor is not allowed to perform this action (e.g. editing someone
 * else's product). Maps to HTTP 403 in Phase 3. */
export class ForbiddenError extends DomainError {}
