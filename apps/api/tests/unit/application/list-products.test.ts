import { describe, it, expect, beforeEach } from 'vitest';
import { ListProductsUseCase } from '../../../src/application/use-cases/ListProducts.js';
import { InMemoryProductRepository, makeProduct } from '../in-memory/index.js';

describe('ListProductsUseCase', () => {
  let products: InMemoryProductRepository;
  let useCase: ListProductsUseCase;

  beforeEach(() => {
    products = new InMemoryProductRepository();
    useCase = new ListProductsUseCase(products);
    // Seeded oldest -> newest. Varied title/description/price/stock/category so a
    // single fixture exercises every filter and sort order.
    products.seed(
      makeProduct({
        id: 'p1',
        title: 'Wireless Headphones',
        description: 'Noise cancelling over-ear',
        priceCents: 8000,
        stock: 5,
        categoryId: 'electronics',
      }),
    );
    products.seed(
      makeProduct({
        id: 'p2',
        title: 'Mechanical Keyboard',
        description: 'Hot-swappable switches',
        priceCents: 13000,
        stock: 0,
        categoryId: 'electronics',
      }),
    );
    products.seed(
      makeProduct({
        id: 'p3',
        title: 'Clean Architecture',
        description: 'A guide to software structure',
        priceCents: 3500,
        stock: 40,
        categoryId: 'books',
      }),
    );
    products.seed(
      makeProduct({
        id: 'p4',
        title: 'Yoga Mat',
        description: 'Non-slip exercise mat',
        priceCents: 3000,
        stock: 50,
        categoryId: 'sports',
      }),
    );
  });

  it('returns the whole catalog with totals when no filter is given', async () => {
    const result = await useCase.execute();
    expect(result.items).toHaveLength(4);
    expect(result.total).toBe(4);
    expect(result.page).toBe(1);
  });

  describe('text search', () => {
    it('matches on the title, case-insensitively', async () => {
      const result = await useCase.execute({ q: 'keyboard' });
      expect(result.items.map((p) => p.id)).toEqual(['p2']);
    });

    it('matches on the description, case-insensitively', async () => {
      const result = await useCase.execute({ q: 'SOFTWARE' });
      expect(result.items.map((p) => p.id)).toEqual(['p3']);
    });

    it('returns no items when nothing matches', async () => {
      const result = await useCase.execute({ q: 'nonexistent' });
      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('filters', () => {
    it('filters by category', async () => {
      const result = await useCase.execute({ categoryId: 'electronics' });
      expect(result.total).toBe(2);
      expect(result.items.every((p) => p.categoryId === 'electronics')).toBe(true);
    });

    it('filters by price range (inclusive)', async () => {
      const result = await useCase.execute({ minPriceCents: 3000, maxPriceCents: 8000 });
      expect(result.items.map((p) => p.id).sort()).toEqual(['p1', 'p3', 'p4']);
    });

    it('filters out-of-stock products when inStock is set', async () => {
      const result = await useCase.execute({ inStock: true });
      expect(result.items.map((p) => p.id)).not.toContain('p2');
      expect(result.total).toBe(3);
    });

    it('combines filters', async () => {
      const result = await useCase.execute({ categoryId: 'electronics', inStock: true });
      expect(result.items.map((p) => p.id)).toEqual(['p1']);
    });
  });

  describe('sorting', () => {
    it('sorts by newest (most recently added first) by default', async () => {
      const result = await useCase.execute();
      expect(result.items.map((p) => p.id)).toEqual(['p4', 'p3', 'p2', 'p1']);
    });

    it('sorts by price ascending', async () => {
      const result = await useCase.execute({ sortBy: 'priceAsc' });
      expect(result.items.map((p) => p.id)).toEqual(['p4', 'p3', 'p1', 'p2']);
    });

    it('sorts by price descending', async () => {
      const result = await useCase.execute({ sortBy: 'priceDesc' });
      expect(result.items.map((p) => p.id)).toEqual(['p2', 'p1', 'p3', 'p4']);
    });
  });

  describe('pagination', () => {
    it('returns the requested page and reports the full total', async () => {
      const result = await useCase.execute({ sortBy: 'priceAsc', page: 1, pageSize: 2 });
      expect(result.items.map((p) => p.id)).toEqual(['p4', 'p3']);
      expect(result.total).toBe(4);
      expect(result.pageSize).toBe(2);
    });

    it('returns the last (partial) page', async () => {
      const result = await useCase.execute({ sortBy: 'priceAsc', page: 2, pageSize: 3 });
      expect(result.items.map((p) => p.id)).toEqual(['p2']);
      expect(result.total).toBe(4);
    });

    it('returns an empty page past the end without losing the total', async () => {
      const result = await useCase.execute({ page: 5, pageSize: 3 });
      expect(result.items).toEqual([]);
      expect(result.total).toBe(4);
      expect(result.page).toBe(5);
    });
  });
});
