import type { IProductImageRepository } from '../../../src/application/ports/IProductImageRepository.js';
import { ProductImage } from '../../../src/domain/entities/ProductImage.js';

/** In-memory IProductImageRepository for unit tests. Stores entity references,
 * so in-place mutations (setCover/moveTo) are reflected without an explicit
 * save — `saveMany` is a no-op-ish re-set that mirrors the real adapter's API. */
export class InMemoryProductImageRepository implements IProductImageRepository {
  private readonly images = new Map<string, ProductImage>();

  async listByProduct(productId: string): Promise<ProductImage[]> {
    return [...this.images.values()]
      .filter((image) => image.productId === productId)
      .sort((a, b) => a.position - b.position);
  }

  async listByProductIds(productIds: string[]): Promise<Map<string, ProductImage[]>> {
    const result = new Map<string, ProductImage[]>();
    for (const id of productIds) {
      result.set(id, await this.listByProduct(id));
    }
    return result;
  }

  async findById(id: string): Promise<ProductImage | null> {
    return this.images.get(id) ?? null;
  }

  async add(image: ProductImage): Promise<void> {
    this.images.set(image.id, image);
  }

  async saveMany(images: ProductImage[]): Promise<void> {
    for (const image of images) {
      this.images.set(image.id, image);
    }
  }

  async delete(id: string): Promise<void> {
    this.images.delete(id);
  }

  /** Test helper: preloads an already-built image. */
  seed(image: ProductImage): ProductImage {
    this.images.set(image.id, image);
    return image;
  }
}
