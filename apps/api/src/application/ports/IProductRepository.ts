import { Product } from '../../domain/entities/Product.js';

export interface ProductListFilter {
  categoryId?: string;
}

export interface IProductRepository {
  findById(id: string): Promise<Product | null>;
  /** Lists products, optionally filtered by category. */
  list(filter?: ProductListFilter): Promise<Product[]>;
  /** Persists a product (create or update). */
  save(product: Product): Promise<void>;
  /** Removes a product by id. */
  delete(id: string): Promise<void>;
}
