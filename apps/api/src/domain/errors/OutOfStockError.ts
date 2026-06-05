import { DomainError } from './DomainError.js';

/** Requested quantity exceeds available stock for a product. Maps to HTTP 409. */
export class OutOfStockError extends DomainError {
  constructor(
    public readonly productId: string,
    public readonly available?: number,
    public readonly requested?: number,
  ) {
    super(
      available !== undefined && requested !== undefined
        ? `Product ${productId} is out of stock: requested ${requested}, available ${available}`
        : `Product ${productId} is out of stock`,
    );
  }
}
