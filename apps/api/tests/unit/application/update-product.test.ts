import { describe, it, expect, beforeEach } from 'vitest';
import { UpdateProductUseCase } from '../../../src/application/use-cases/UpdateProduct.js';
import {
  ForbiddenError,
  ProductNotFoundError,
  ValidationError,
} from '../../../src/domain/errors/index.js';
import {
  InMemoryProductRepository,
  InMemoryCategoryRepository,
  makeProduct,
  makeSeller,
} from '../in-memory/index.js';

describe('UpdateProductUseCase', () => {
  let products: InMemoryProductRepository;
  let categories: InMemoryCategoryRepository;
  let useCase: UpdateProductUseCase;

  beforeEach(() => {
    products = new InMemoryProductRepository();
    categories = new InMemoryCategoryRepository();
    categories.seed({ id: 'category-1', name: 'Electronics' });
    useCase = new UpdateProductUseCase(products, categories);
    products.seed(makeProduct({ id: 'p1', sellerId: 'owner', priceCents: 1000, stock: 10 }));
  });

  it('lets the owning seller update their product', async () => {
    const owner = makeSeller({ id: 'owner' });
    const updated = await useCase.execute(owner, 'p1', { priceCents: 2500, stock: 3 });

    expect(updated.priceCents).toBe(2500);
    expect(updated.stock).toBe(3);
  });

  it('throws ForbiddenError when a different seller tries to update it', async () => {
    const stranger = makeSeller({ id: 'someone-else' });
    await expect(
      useCase.execute(stranger, 'p1', { priceCents: 2500 }),
    ).rejects.toThrow(ForbiddenError);
  });

  it('throws ProductNotFoundError for an unknown product', async () => {
    const owner = makeSeller({ id: 'owner' });
    await expect(
      useCase.execute(owner, 'missing', { priceCents: 2500 }),
    ).rejects.toThrow(ProductNotFoundError);
  });

  it('rejects an invalid price with ValidationError', async () => {
    const owner = makeSeller({ id: 'owner' });
    await expect(useCase.execute(owner, 'p1', { priceCents: 0 })).rejects.toThrow(ValidationError);
  });

  it('rejects an unknown category with ValidationError', async () => {
    const owner = makeSeller({ id: 'owner' });
    await expect(
      useCase.execute(owner, 'p1', { categoryId: 'nope' }),
    ).rejects.toThrow(ValidationError);
  });
});
