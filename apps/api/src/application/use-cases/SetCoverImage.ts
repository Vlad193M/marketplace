import { ProductImage } from '../../domain/entities/ProductImage.js';
import { User } from '../../domain/entities/User.js';
import { ProductImageNotFoundError } from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';
import type { IProductImageRepository } from '../ports/IProductImageRepository.js';
import { loadOwnedProduct } from '../support/authorizeProductOwner.js';

/**
 * Sets a product's cover image. SELLER-only and owner-checked. Marks the chosen
 * image as cover and clears the flag on the previous one, keeping exactly one
 * cover. Returns the product's images (sorted by position).
 */
export class SetCoverImageUseCase {
  constructor(
    private readonly products: IProductRepository,
    private readonly images: IProductImageRepository,
  ) {}

  async execute(actor: User, productId: string, imageId: string): Promise<ProductImage[]> {
    await loadOwnedProduct(this.products, actor, productId);

    const images = await this.images.listByProduct(productId);
    if (!images.some((image) => image.id === imageId)) {
      throw new ProductImageNotFoundError(imageId);
    }

    const changed: ProductImage[] = [];
    for (const image of images) {
      const shouldBeCover = image.id === imageId;
      if (image.isCover !== shouldBeCover) {
        image.setCover(shouldBeCover);
        changed.push(image);
      }
    }
    await this.images.saveMany(changed);

    return images;
  }
}
