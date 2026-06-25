import { ProductImage } from '../../domain/entities/ProductImage.js';
import { User } from '../../domain/entities/User.js';
import { ProductImageNotFoundError } from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';
import type { IProductImageRepository } from '../ports/IProductImageRepository.js';
import type { FileStorage } from '../ports/IFileStorage.js';
import { loadOwnedProduct } from '../support/authorizeProductOwner.js';

/**
 * Deletes one image from a product. SELLER-only and owner-checked. Removes the
 * file via the storage port; if the deleted image was the cover, the next image
 * (lowest position) is promoted so the product keeps exactly one cover. Returns
 * the product's remaining images (sorted by position).
 */
export class DeleteProductImageUseCase {
  constructor(
    private readonly products: IProductRepository,
    private readonly images: IProductImageRepository,
    private readonly storage: FileStorage,
  ) {}

  async execute(actor: User, productId: string, imageId: string): Promise<ProductImage[]> {
    await loadOwnedProduct(this.products, actor, productId);

    const image = await this.images.findById(imageId);
    if (!image || image.productId !== productId) {
      throw new ProductImageNotFoundError(imageId);
    }

    await this.storage.delete(image.storageKey);
    await this.images.delete(imageId);

    if (image.isCover) {
      const remaining = await this.images.listByProduct(productId);
      const next = remaining[0];
      if (next) {
        next.setCover(true);
        await this.images.saveMany([next]);
      }
    }

    return this.images.listByProduct(productId);
  }
}
