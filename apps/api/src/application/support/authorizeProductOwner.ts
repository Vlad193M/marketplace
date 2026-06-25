import type { Product } from '../../domain/entities/Product.js';
import type { User } from '../../domain/entities/User.js';
import { ForbiddenError, ProductNotFoundError } from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';

/** Loads a product and asserts the actor is its owner (seller). Shared by the
 * image use-cases, which all gate on product ownership. */
export async function loadOwnedProduct(
  products: IProductRepository,
  actor: User,
  productId: string,
): Promise<Product> {
  const product = await products.findById(productId);
  if (!product) {
    throw new ProductNotFoundError(productId);
  }
  if (!product.ownedBy(actor.id)) {
    throw new ForbiddenError('You can only modify your own products');
  }
  return product;
}
