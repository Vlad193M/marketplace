import { ProductImage } from '../../domain/entities/ProductImage.js';

export interface IProductImageRepository {
  /** All images for a product, sorted by ascending position. */
  listByProduct(productId: string): Promise<ProductImage[]>;
  /** Images for several products at once, grouped by productId (each group
   * sorted by position). Avoids an N+1 when presenting the catalog. */
  listByProductIds(productIds: string[]): Promise<Map<string, ProductImage[]>>;
  findById(id: string): Promise<ProductImage | null>;
  /** Persists a newly created image. */
  add(image: ProductImage): Promise<void>;
  /** Persists changes to existing images (position and/or cover flag). */
  saveMany(images: ProductImage[]): Promise<void>;
  delete(id: string): Promise<void>;
}
