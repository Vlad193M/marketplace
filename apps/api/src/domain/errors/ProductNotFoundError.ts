import { DomainError } from './DomainError.js';

/** A referenced product does not exist. Maps to HTTP 404. */
export class ProductNotFoundError extends DomainError {
  constructor(public readonly productId: string) {
    super(`Product ${productId} was not found`);
  }
}
