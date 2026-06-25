import { MAX_IMAGES_PER_PRODUCT } from '@marketplace/shared';
import { ProductImage, assertValidImageUpload } from '../../domain/entities/ProductImage.js';
import { User } from '../../domain/entities/User.js';
import { TooManyImagesError, ValidationError } from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';
import type { IProductImageRepository } from '../ports/IProductImageRepository.js';
import type { FileStorage } from '../ports/IFileStorage.js';
import { loadOwnedProduct } from '../support/authorizeProductOwner.js';

/** A file already parsed from the multipart request in the interfaces layer and
 * handed to the use-case. The application never parses the request itself. */
export interface UploadedImage {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
  /** Size in bytes. */
  size: number;
}

/**
 * Adds one or more images to a product. SELLER-only and owner-checked. Enforces
 * the per-product image cap and per-file type/size rules, and makes the first
 * image the cover when the product has none. Returns the product's full image
 * list (sorted by position) after the operation.
 */
export class AddProductImagesUseCase {
  constructor(
    private readonly products: IProductRepository,
    private readonly images: IProductImageRepository,
    private readonly storage: FileStorage,
  ) {}

  async execute(actor: User, productId: string, files: UploadedImage[]): Promise<ProductImage[]> {
    await loadOwnedProduct(this.products, actor, productId);

    if (files.length === 0) {
      throw new ValidationError('At least one image is required');
    }

    const existing = await this.images.listByProduct(productId);
    if (existing.length + files.length > MAX_IMAGES_PER_PRODUCT) {
      throw new TooManyImagesError(`A product may have at most ${MAX_IMAGES_PER_PRODUCT} images`);
    }

    // Validate every file up front, so one bad file in the batch never leaves a
    // partial upload persisted.
    for (const file of files) {
      assertValidImageUpload({ mimeType: file.mimeType, size: file.size });
    }

    const nextPosition =
      existing.length === 0 ? 0 : Math.max(...existing.map((image) => image.position)) + 1;
    const hasCover = existing.some((image) => image.isCover);

    for (const [index, file] of files.entries()) {
      const stored = await this.storage.save({
        buffer: file.buffer,
        mimeType: file.mimeType,
        originalName: file.originalName,
      });
      const image = ProductImage.create({
        productId,
        storageKey: stored.storageKey,
        url: stored.url,
        position: nextPosition + index,
        // First-ever image becomes the cover so the "exactly one cover" rule holds.
        isCover: !hasCover && index === 0,
      });
      await this.images.add(image);
    }

    return this.images.listByProduct(productId);
  }
}
