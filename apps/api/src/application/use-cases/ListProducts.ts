import { Product } from '../../domain/entities/Product.js';
import type { IProductRepository, ProductListFilter } from '../ports/IProductRepository.js';

/** Lists the product catalog, optionally filtered by category. */
export class ListProductsUseCase {
  constructor(private readonly products: IProductRepository) {}

  async execute(filter?: ProductListFilter): Promise<Product[]> {
    return this.products.list(filter);
  }
}
