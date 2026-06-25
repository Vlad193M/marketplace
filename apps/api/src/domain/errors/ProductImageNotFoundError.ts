import { DomainError } from './DomainError.js';

/** The referenced product image does not exist (or not on this product). Maps
 * to HTTP 404. */
export class ProductImageNotFoundError extends DomainError {
  constructor(imageId: string) {
    super(`Product image ${imageId} not found`);
  }
}
