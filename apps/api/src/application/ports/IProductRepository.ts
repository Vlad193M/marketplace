import type { ProductSort } from '@marketplace/shared';
import { Product } from '../../domain/entities/Product.js';

/** Catalog query: search, filters, sort, and pagination. Every field is
 * optional — the repository applies sensible defaults (page 1, default size,
 * newest first). */
export interface ProductListFilter {
  /** Free-text search over title + description (case-insensitive). */
  q?: string;
  categoryId?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  /** When true, only products with stock > 0 are returned. */
  inStock?: boolean;
  sortBy?: ProductSort;
  page?: number;
  pageSize?: number;
}

/** A page of products plus the total matching the filters (for pagination). */
export interface PaginatedProducts {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
}

export interface IProductRepository {
  findById(id: string): Promise<Product | null>;
  /** Lists products matching the filter, paginated and sorted. */
  list(filter?: ProductListFilter): Promise<PaginatedProducts>;
  /** Persists a product (create or update). */
  save(product: Product): Promise<void>;
  /** Removes a product by id. */
  delete(id: string): Promise<void>;
}
