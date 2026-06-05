import type { CreateProductInput } from '@marketplace/shared';
import { Product } from '../../domain/entities/Product.js';
import { User } from '../../domain/entities/User.js';
import { ForbiddenError, ValidationError } from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';
import type { ICategoryRepository } from '../ports/ICategoryRepository.js';

/** Creates a product on behalf of a seller. Only SELLER accounts may create
 * products, and the referenced category must exist. */
export class CreateProductUseCase {
  constructor(
    private readonly products: IProductRepository,
    private readonly categories: ICategoryRepository,
  ) {}

  async execute(actor: User, input: CreateProductInput): Promise<Product> {
    if (!actor.isSeller()) {
      throw new ForbiddenError('Only sellers can create products');
    }
    const category = await this.categories.findById(input.categoryId);
    if (!category) {
      throw new ValidationError(`Category ${input.categoryId} does not exist`);
    }
    // Product.create enforces the price (> 0) and stock (>= 0) invariants.
    const product = Product.create({
      title: input.title,
      description: input.description,
      priceCents: input.priceCents,
      stock: input.stock,
      categoryId: input.categoryId,
      sellerId: actor.id,
    });
    await this.products.save(product);
    return product;
  }
}
