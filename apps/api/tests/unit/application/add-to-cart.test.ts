import { describe, it, expect, beforeEach } from 'vitest';
import { AddToCartUseCase } from '../../../src/application/use-cases/AddToCart.js';
import { OutOfStockError, ProductNotFoundError } from '../../../src/domain/errors/index.js';
import {
  InMemoryProductRepository,
  InMemoryCartRepository,
  makeProduct,
} from '../in-memory/index.js';

describe('AddToCartUseCase', () => {
  let products: InMemoryProductRepository;
  let carts: InMemoryCartRepository;
  let useCase: AddToCartUseCase;

  beforeEach(() => {
    products = new InMemoryProductRepository();
    carts = new InMemoryCartRepository();
    useCase = new AddToCartUseCase(products, carts);
    products.seed(makeProduct({ id: 'p1', priceCents: 1000, stock: 5 }));
  });

  it('adds a product to a new cart with the product unit price', async () => {
    const cart = await useCase.execute('buyer-1', { productId: 'p1', quantity: 2 });

    expect(cart.findItem('p1')?.quantity).toBe(2);
    expect(cart.totalCents).toBe(2000);
    expect(await carts.findByUser('buyer-1')).not.toBeNull();
  });

  it('increments quantity when the product is already in the cart', async () => {
    await useCase.execute('buyer-1', { productId: 'p1', quantity: 2 });
    const cart = await useCase.execute('buyer-1', { productId: 'p1', quantity: 1 });

    expect(cart.findItem('p1')?.quantity).toBe(3);
  });

  it('throws OutOfStockError when requested quantity exceeds stock', async () => {
    await expect(useCase.execute('buyer-1', { productId: 'p1', quantity: 6 })).rejects.toThrow(
      OutOfStockError,
    );
  });

  it('throws OutOfStockError when the cumulative quantity exceeds stock', async () => {
    await useCase.execute('buyer-1', { productId: 'p1', quantity: 4 });
    await expect(useCase.execute('buyer-1', { productId: 'p1', quantity: 2 })).rejects.toThrow(
      OutOfStockError,
    );
  });

  it('throws ProductNotFoundError for an unknown product', async () => {
    await expect(useCase.execute('buyer-1', { productId: 'missing', quantity: 1 })).rejects.toThrow(
      ProductNotFoundError,
    );
  });
});
