import type { UpdateProductInput } from '@marketplace/shared';
import { Product } from '../../domain/entities/Product.js';
import { User } from '../../domain/entities/User.js';
import {
  ForbiddenError,
  ProductNotFoundError,
  ValidationError,
} from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';
import type { ICategoryRepository } from '../ports/ICategoryRepository.js';

/** Updates a product. The actor must be the product's owner (seller). Field
 * invariants are enforced by the Product entity's setters. */
export class UpdateProductUseCase {
  constructor(
    private readonly products: IProductRepository,
    private readonly categories: ICategoryRepository,
  ) {}

  async execute(actor: User, productId: string, input: UpdateProductInput): Promise<Product> {
    const product = await this.products.findById(productId);
    if (!product) {
      throw new ProductNotFoundError(productId);
    }
    if (!product.ownedBy(actor.id)) {
      throw new ForbiddenError('You can only edit your own products');
    }

    if (input.categoryId !== undefined) {
      const category = await this.categories.findById(input.categoryId);
      if (!category) {
        throw new ValidationError(`Category ${input.categoryId} does not exist`);
      }
      product.changeCategory(input.categoryId);
    }
    if (input.title !== undefined) {
      product.rename(input.title);
    }
    if (input.description !== undefined) {
      product.changeDescription(input.description);
    }
    if (input.priceCents !== undefined) {
      product.changePrice(input.priceCents);
    }
    if (input.stock !== undefined) {
      product.changeStock(input.stock);
    }

    await this.products.save(product);
    return product;
  }
}
