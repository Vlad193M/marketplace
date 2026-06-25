import { DomainError } from './DomainError.js';

/** An uploaded file exceeds the maximum allowed size. Maps to HTTP 413. */
export class FileTooLargeError extends DomainError {}
