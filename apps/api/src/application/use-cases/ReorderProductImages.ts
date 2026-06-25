import { ProductImage } from '../../domain/entities/ProductImage.js';
import { User } from '../../domain/entities/User.js';
import { ValidationError } from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';
import type { IProductImageRepository } from '../ports/IProductImageRepository.js';
import { loadOwnedProduct } from '../support/authorizeProductOwner.js';

/**
 * Reorders a product's images. SELLER-only and owner-checked. `imageIds` must be
 * a permutation of the product's current image ids; each id's index becomes its
 * new position. The cover flag is untouched. Returns the images (sorted by the
 * new position).
 */
export class ReorderProductImagesUseCase {
  constructor(
    private readonly products: IProductRepository,
    private readonly images: IProductImageRepository,
  ) {}

  async execute(actor: User, productId: string, imageIds: string[]): Promise<ProductImage[]> {
    await loadOwnedProduct(this.products, actor, productId);

    const images = await this.images.listByProduct(productId);
    const given = new Set(imageIds);
    const isPermutation =
      imageIds.length === images.length &&
      given.size === imageIds.length &&
      images.every((image) => given.has(image.id));
    if (!isPermutation) {
      throw new ValidationError('imageIds must list every image of the product exactly once');
    }

    const byId = new Map(images.map((image) => [image.id, image]));
    imageIds.forEach((id, index) => {
      const image = byId.get(id);
      if (image) {
        image.moveTo(index);
      }
    });
    await this.images.saveMany(images);

    return [...images].sort((a, b) => a.position - b.position);
  }
}
