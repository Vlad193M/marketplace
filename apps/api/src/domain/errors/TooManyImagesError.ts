import { DomainError } from './DomainError.js';

/** A product would exceed the maximum number of images. Maps to HTTP 409. */
export class TooManyImagesError extends DomainError {}
