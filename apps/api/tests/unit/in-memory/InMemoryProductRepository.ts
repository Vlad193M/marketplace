import type {
  IProductRepository,
  ProductListFilter,
} from '../../../src/application/ports/IProductRepository.js';
import { Product } from '../../../src/domain/entities/Product.js';

/** In-memory IProductRepository for unit tests. */
export class InMemoryProductRepository implements IProductRepository {
  private readonly products = new Map<string, Product>();

  async findById(id: string): Promise<Product | null> {
    return this.products.get(id) ?? null;
  }

  async list(filter?: ProductListFilter): Promise<Product[]> {
    const all = [...this.products.values()];
    if (filter?.categoryId) {
      return all.filter((product) => product.categoryId === filter.categoryId);
    }
    return all;
  }

  async save(product: Product): Promise<void> {
    this.products.set(product.id, product);
  }

  async delete(id: string): Promise<void> {
    this.products.delete(id);
  }

  /** Test helper: preloads an already-built product. */
  seed(product: Product): Product {
    this.products.set(product.id, product);
    return product;
  }
}
