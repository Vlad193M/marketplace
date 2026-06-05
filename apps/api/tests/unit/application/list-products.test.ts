import { describe, it, expect, beforeEach } from 'vitest';
import { ListProductsUseCase } from '../../../src/application/use-cases/ListProducts.js';
import { InMemoryProductRepository, makeProduct } from '../in-memory/index.js';

describe('ListProductsUseCase', () => {
  let products: InMemoryProductRepository;
  let useCase: ListProductsUseCase;

  beforeEach(() => {
    products = new InMemoryProductRepository();
    useCase = new ListProductsUseCase(products);
    products.seed(makeProduct({ id: 'p1', categoryId: 'electronics' }));
    products.seed(makeProduct({ id: 'p2', categoryId: 'electronics' }));
    products.seed(makeProduct({ id: 'p3', categoryId: 'books' }));
  });

  it('returns the whole catalog when no filter is given', async () => {
    const result = await useCase.execute();
    expect(result).toHaveLength(3);
  });

  it('filters products by category', async () => {
    const result = await useCase.execute({ categoryId: 'electronics' });
    expect(result).toHaveLength(2);
    expect(result.every((p) => p.categoryId === 'electronics')).toBe(true);
  });

  it('returns an empty list for a category with no products', async () => {
    const result = await useCase.execute({ categoryId: 'toys' });
    expect(result).toEqual([]);
  });
});
