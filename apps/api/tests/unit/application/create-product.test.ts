import { describe, it, expect, beforeEach } from 'vitest';
import { CreateProductUseCase } from '../../../src/application/use-cases/CreateProduct.js';
import { ForbiddenError, ValidationError } from '../../../src/domain/errors/index.js';
import {
  InMemoryProductRepository,
  InMemoryCategoryRepository,
  makeSeller,
  makeBuyer,
} from '../in-memory/index.js';

describe('CreateProductUseCase', () => {
  let products: InMemoryProductRepository;
  let categories: InMemoryCategoryRepository;
  let useCase: CreateProductUseCase;

  const validInput = {
    title: 'Gadget',
    description: 'A useful gadget',
    priceCents: 1999,
    stock: 5,
    categoryId: 'category-1',
  };

  beforeEach(() => {
    products = new InMemoryProductRepository();
    categories = new InMemoryCategoryRepository();
    categories.seed({ id: 'category-1', name: 'Electronics' });
    useCase = new CreateProductUseCase(products, categories);
  });

  it('lets a seller create a product owned by them', async () => {
    const seller = makeSeller({ id: 'seller-7' });
    const product = await useCase.execute(seller, validInput);

    expect(product.sellerId).toBe('seller-7');
    expect(product.priceCents).toBe(1999);
    expect(await products.findById(product.id)).not.toBeNull();
  });

  it('rejects a non-seller with ForbiddenError', async () => {
    const buyer = makeBuyer();
    await expect(useCase.execute(buyer, validInput)).rejects.toThrow(ForbiddenError);
  });

  it('rejects an invalid price (<= 0) with ValidationError', async () => {
    const seller = makeSeller();
    await expect(
      useCase.execute(seller, { ...validInput, priceCents: 0 }),
    ).rejects.toThrow(ValidationError);
  });

  it('rejects negative stock with ValidationError', async () => {
    const seller = makeSeller();
    await expect(
      useCase.execute(seller, { ...validInput, stock: -1 }),
    ).rejects.toThrow(ValidationError);
  });

  it('rejects a non-existent category with ValidationError', async () => {
    const seller = makeSeller();
    await expect(
      useCase.execute(seller, { ...validInput, categoryId: 'does-not-exist' }),
    ).rejects.toThrow(ValidationError);
  });
});
