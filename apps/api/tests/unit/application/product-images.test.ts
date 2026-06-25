import { describe, it, expect, beforeEach } from 'vitest';
import { MAX_IMAGES_PER_PRODUCT, MAX_IMAGE_SIZE_BYTES } from '@marketplace/shared';
import {
  AddProductImagesUseCase,
  DeleteProductImageUseCase,
  SetCoverImageUseCase,
  ReorderProductImagesUseCase,
} from '../../../src/application/use-cases/index.js';
import type { UploadedImage } from '../../../src/application/use-cases/AddProductImages.js';
import {
  FileTooLargeError,
  ForbiddenError,
  ProductImageNotFoundError,
  ProductNotFoundError,
  TooManyImagesError,
  ValidationError,
} from '../../../src/domain/errors/index.js';
import {
  FakeFileStorage,
  InMemoryProductImageRepository,
  InMemoryProductRepository,
  makeProduct,
  makeProductImage,
  makeSeller,
} from '../in-memory/index.js';

/** Builds a valid in-memory uploaded file (a tiny JPEG buffer by default). */
function makeUpload(overrides: Partial<UploadedImage> = {}): UploadedImage {
  const buffer = overrides.buffer ?? Buffer.from('fake-image-bytes');
  return {
    buffer,
    mimeType: overrides.mimeType ?? 'image/jpeg',
    originalName: overrides.originalName ?? 'photo.jpg',
    size: overrides.size ?? buffer.length,
  };
}

describe('Product image use-cases', () => {
  let products: InMemoryProductRepository;
  let images: InMemoryProductImageRepository;
  let storage: FakeFileStorage;
  const owner = makeSeller({ id: 'owner' });

  beforeEach(() => {
    products = new InMemoryProductRepository();
    images = new InMemoryProductImageRepository();
    storage = new FakeFileStorage();
    products.seed(makeProduct({ id: 'p1', sellerId: 'owner' }));
  });

  describe('AddProductImages', () => {
    let useCase: AddProductImagesUseCase;
    beforeEach(() => {
      useCase = new AddProductImagesUseCase(products, images, storage);
    });

    it('saves files via the storage port and persists image rows', async () => {
      const result = await useCase.execute(owner, 'p1', [makeUpload(), makeUpload()]);

      expect(result).toHaveLength(2);
      expect(storage.saved).toHaveLength(2);
      const stored = await images.listByProduct('p1');
      expect(stored).toHaveLength(2);
      expect(stored.map((i) => i.position)).toEqual([0, 1]);
      expect(stored[0].url).toBe('/uploads/fake-key-1');
    });

    it('makes the first image the cover when the product had none', async () => {
      await useCase.execute(owner, 'p1', [makeUpload(), makeUpload()]);
      const stored = await images.listByProduct('p1');
      expect(stored.filter((i) => i.isCover)).toHaveLength(1);
      expect(stored[0].isCover).toBe(true);
    });

    it('does not change the cover when one already exists', async () => {
      images.seed(makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }));
      await useCase.execute(owner, 'p1', [makeUpload()]);
      const stored = await images.listByProduct('p1');
      expect(stored.filter((i) => i.isCover)).toHaveLength(1);
      expect(stored.find((i) => i.id === 'a')?.isCover).toBe(true);
    });

    it('appends after existing images', async () => {
      images.seed(makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }));
      images.seed(makeProductImage({ id: 'b', productId: 'p1', position: 1 }));
      await useCase.execute(owner, 'p1', [makeUpload()]);
      const stored = await images.listByProduct('p1');
      expect(stored.map((i) => i.position)).toEqual([0, 1, 2]);
    });

    it('rejects an unsupported MIME type with ValidationError', async () => {
      await expect(
        useCase.execute(owner, 'p1', [makeUpload({ mimeType: 'image/gif' })]),
      ).rejects.toThrow(ValidationError);
      // Nothing should have been stored.
      expect(storage.saved).toHaveLength(0);
      expect(await images.listByProduct('p1')).toHaveLength(0);
    });

    it('rejects a file over the size limit with FileTooLargeError', async () => {
      await expect(
        useCase.execute(owner, 'p1', [makeUpload({ size: MAX_IMAGE_SIZE_BYTES + 1 })]),
      ).rejects.toThrow(FileTooLargeError);
      expect(storage.saved).toHaveLength(0);
    });

    it('rejects exceeding the per-product image limit with TooManyImagesError', async () => {
      for (let i = 0; i < MAX_IMAGES_PER_PRODUCT; i++) {
        images.seed(makeProductImage({ id: `seed-${i}`, productId: 'p1', position: i }));
      }
      await expect(useCase.execute(owner, 'p1', [makeUpload()])).rejects.toThrow(
        TooManyImagesError,
      );
      expect(storage.saved).toHaveLength(0);
    });

    it('rejects an empty upload with ValidationError', async () => {
      await expect(useCase.execute(owner, 'p1', [])).rejects.toThrow(ValidationError);
    });

    it('forbids a non-owner from adding images', async () => {
      const stranger = makeSeller({ id: 'stranger' });
      await expect(useCase.execute(stranger, 'p1', [makeUpload()])).rejects.toThrow(ForbiddenError);
    });

    it('throws ProductNotFoundError for an unknown product', async () => {
      await expect(useCase.execute(owner, 'missing', [makeUpload()])).rejects.toThrow(
        ProductNotFoundError,
      );
    });
  });

  describe('DeleteProductImage', () => {
    let useCase: DeleteProductImageUseCase;
    beforeEach(() => {
      useCase = new DeleteProductImageUseCase(products, images, storage);
    });

    it('removes the image from storage and the repository', async () => {
      const img = images.seed(
        makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }),
      );
      await useCase.execute(owner, 'p1', 'a');
      expect(storage.deleted).toContain(img.storageKey);
      expect(await images.findById('a')).toBeNull();
    });

    it('promotes the next image to cover when the cover is deleted', async () => {
      images.seed(makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }));
      images.seed(makeProductImage({ id: 'b', productId: 'p1', position: 1 }));
      images.seed(makeProductImage({ id: 'c', productId: 'p1', position: 2 }));

      await useCase.execute(owner, 'p1', 'a');

      const stored = await images.listByProduct('p1');
      expect(stored.filter((i) => i.isCover)).toHaveLength(1);
      expect(stored[0].id).toBe('b');
      expect(stored[0].isCover).toBe(true);
    });

    it('leaves no cover when the last image is deleted', async () => {
      images.seed(makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }));
      await useCase.execute(owner, 'p1', 'a');
      expect(await images.listByProduct('p1')).toHaveLength(0);
    });

    it('does not change the cover when a non-cover image is deleted', async () => {
      images.seed(makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }));
      images.seed(makeProductImage({ id: 'b', productId: 'p1', position: 1 }));
      await useCase.execute(owner, 'p1', 'b');
      const stored = await images.listByProduct('p1');
      expect(stored.find((i) => i.id === 'a')?.isCover).toBe(true);
    });

    it('throws ProductImageNotFoundError when the image is on another product', async () => {
      products.seed(makeProduct({ id: 'p2', sellerId: 'owner' }));
      images.seed(makeProductImage({ id: 'x', productId: 'p2', position: 0 }));
      await expect(useCase.execute(owner, 'p1', 'x')).rejects.toThrow(ProductImageNotFoundError);
    });

    it('forbids a non-owner from deleting an image', async () => {
      images.seed(makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }));
      const stranger = makeSeller({ id: 'stranger' });
      await expect(useCase.execute(stranger, 'p1', 'a')).rejects.toThrow(ForbiddenError);
    });
  });

  describe('SetCoverImage', () => {
    let useCase: SetCoverImageUseCase;
    beforeEach(() => {
      useCase = new SetCoverImageUseCase(products, images);
    });

    it('moves the cover from the old image to the new one', async () => {
      images.seed(makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }));
      images.seed(makeProductImage({ id: 'b', productId: 'p1', position: 1 }));

      await useCase.execute(owner, 'p1', 'b');

      const stored = await images.listByProduct('p1');
      expect(stored.find((i) => i.id === 'a')?.isCover).toBe(false);
      expect(stored.find((i) => i.id === 'b')?.isCover).toBe(true);
      expect(stored.filter((i) => i.isCover)).toHaveLength(1);
    });

    it('throws ProductImageNotFoundError for an unknown image', async () => {
      images.seed(makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }));
      await expect(useCase.execute(owner, 'p1', 'missing')).rejects.toThrow(
        ProductImageNotFoundError,
      );
    });

    it('forbids a non-owner from setting the cover', async () => {
      images.seed(makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }));
      const stranger = makeSeller({ id: 'stranger' });
      await expect(useCase.execute(stranger, 'p1', 'a')).rejects.toThrow(ForbiddenError);
    });
  });

  describe('ReorderProductImages', () => {
    let useCase: ReorderProductImagesUseCase;
    beforeEach(() => {
      useCase = new ReorderProductImagesUseCase(products, images);
      images.seed(makeProductImage({ id: 'a', productId: 'p1', position: 0, isCover: true }));
      images.seed(makeProductImage({ id: 'b', productId: 'p1', position: 1 }));
      images.seed(makeProductImage({ id: 'c', productId: 'p1', position: 2 }));
    });

    it('reassigns positions to match the given order', async () => {
      await useCase.execute(owner, 'p1', ['c', 'a', 'b']);
      const stored = await images.listByProduct('p1');
      expect(stored.map((i) => i.id)).toEqual(['c', 'a', 'b']);
      expect(stored.map((i) => i.position)).toEqual([0, 1, 2]);
    });

    it('preserves which image is the cover regardless of order', async () => {
      await useCase.execute(owner, 'p1', ['c', 'a', 'b']);
      const stored = await images.listByProduct('p1');
      expect(stored.filter((i) => i.isCover)).toHaveLength(1);
      expect(stored.find((i) => i.id === 'a')?.isCover).toBe(true);
    });

    it('rejects an order that is not a permutation of the images', async () => {
      await expect(useCase.execute(owner, 'p1', ['a', 'b'])).rejects.toThrow(ValidationError);
      await expect(useCase.execute(owner, 'p1', ['a', 'b', 'x'])).rejects.toThrow(ValidationError);
      await expect(useCase.execute(owner, 'p1', ['a', 'a', 'b'])).rejects.toThrow(ValidationError);
    });

    it('forbids a non-owner from reordering', async () => {
      const stranger = makeSeller({ id: 'stranger' });
      await expect(useCase.execute(stranger, 'p1', ['c', 'b', 'a'])).rejects.toThrow(
        ForbiddenError,
      );
    });
  });
});
