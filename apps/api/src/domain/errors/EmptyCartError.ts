import { DomainError } from './DomainError.js';

/** An order was requested for an empty (or missing) cart. Maps to HTTP 400. */
export class EmptyCartError extends DomainError {
  constructor() {
    super('Cannot create an order from an empty cart');
  }
}
