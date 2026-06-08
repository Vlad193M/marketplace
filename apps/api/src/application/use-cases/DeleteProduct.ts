import { User } from '../../domain/entities/User.js';
import { ForbiddenError, ProductNotFoundError } from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';

/** Deletes a product. The actor must be the product's owner (seller). */
export class DeleteProductUseCase {
  constructor(private readonly products: IProductRepository) {}

  async execute(actor: User, productId: string): Promise<void> {
    const product = await this.products.findById(productId);
    if (!product) {
      throw new ProductNotFoundError(productId);
    }
    if (!product.ownedBy(actor.id)) {
      throw new ForbiddenError('You can only delete your own products');
    }
    await this.products.delete(productId);
  }
}
