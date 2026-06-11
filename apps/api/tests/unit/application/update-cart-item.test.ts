import { describe, it, expect, beforeEach } from 'vitest';
import { UpdateCartItemUseCase } from '../../../src/application/use-cases/UpdateCartItem.js';
import { OutOfStockError, ProductNotFoundError } from '../../../src/domain/errors/index.js';
import {
  InMemoryProductRepository,
  InMemoryCartRepository,
  makeProduct,
} from '../in-memory/index.js';

describe('UpdateCartItemUseCase', () => {
  let products: InMemoryProductRepository;
  let carts: InMemoryCartRepository;
  let useCase: UpdateCartItemUseCase;

  beforeEach(() => {
    products = new InMemoryProductRepository();
    carts = new InMemoryCartRepository();
    useCase = new UpdateCartItemUseCase(products, carts);
    products.seed(makeProduct({ id: 'p1', priceCents: 1000, stock: 5 }));
    carts.seed('buyer-1', [{ productId: 'p1', quantity: 2, unitPriceCents: 1000 }]);
  });

  it('updates the quantity of an existing item', async () => {
    const cart = await useCase.execute('buyer-1', { productId: 'p1', quantity: 4 });
    expect(cart.findItem('p1')?.quantity).toBe(4);
    expect(cart.totalCents).toBe(4000);
  });

  it('removes the item when quantity is 0', async () => {
    const cart = await useCase.execute('buyer-1', { productId: 'p1', quantity: 0 });
    expect(cart.findItem('p1')).toBeUndefined();
    expect(cart.isEmpty()).toBe(true);
  });

  it('throws OutOfStockError when the new quantity exceeds stock', async () => {
    await expect(useCase.execute('buyer-1', { productId: 'p1', quantity: 99 })).rejects.toThrow(
      OutOfStockError,
    );
  });

  it('throws ProductNotFoundError when the item is not in the cart', async () => {
    await expect(
      useCase.execute('buyer-1', { productId: 'not-in-cart', quantity: 1 }),
    ).rejects.toThrow(ProductNotFoundError);
  });

  it('throws ProductNotFoundError when the buyer has no cart', async () => {
    await expect(
      useCase.execute('buyer-without-cart', { productId: 'p1', quantity: 1 }),
    ).rejects.toThrow(ProductNotFoundError);
  });
});
