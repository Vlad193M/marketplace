import { describe, it, expect, beforeEach } from 'vitest';
import { CreateOrderUseCase } from '../../../src/application/use-cases/CreateOrder.js';
import { EmptyCartError, OutOfStockError } from '../../../src/domain/errors/index.js';
import {
  InMemoryProductRepository,
  InMemoryOrderRepository,
  InMemoryCartRepository,
  makeProduct,
} from '../in-memory/index.js';

describe('CreateOrderUseCase', () => {
  let products: InMemoryProductRepository;
  let orders: InMemoryOrderRepository;
  let carts: InMemoryCartRepository;
  let useCase: CreateOrderUseCase;

  beforeEach(() => {
    products = new InMemoryProductRepository();
    orders = new InMemoryOrderRepository();
    carts = new InMemoryCartRepository();
    useCase = new CreateOrderUseCase(products, orders, carts);
  });

  it('throws EmptyCartError when the buyer has no cart', async () => {
    await expect(useCase.execute('buyer-1')).rejects.toThrow(EmptyCartError);
  });

  it('throws EmptyCartError when the cart exists but is empty', async () => {
    carts.seed('buyer-1', []);
    await expect(useCase.execute('buyer-1')).rejects.toThrow(EmptyCartError);
  });

  it('throws OutOfStockError when an item exceeds available stock', async () => {
    products.seed(makeProduct({ id: 'p1', priceCents: 1000, stock: 1 }));
    carts.seed('buyer-1', [{ productId: 'p1', quantity: 5, unitPriceCents: 1000 }]);

    await expect(useCase.execute('buyer-1')).rejects.toThrow(OutOfStockError);
  });

  it('snapshots prices, decrements stock, clears the cart and computes the total', async () => {
    products.seed(makeProduct({ id: 'p1', priceCents: 1000, stock: 10 }));
    products.seed(makeProduct({ id: 'p2', priceCents: 500, stock: 4 }));
    carts.seed('buyer-1', [
      { productId: 'p1', quantity: 2, unitPriceCents: 1000 },
      { productId: 'p2', quantity: 3, unitPriceCents: 500 },
    ]);

    const order = await useCase.execute('buyer-1');

    // Total computed from snapshotted prices: 2*1000 + 3*500 = 3500
    expect(order.totalCents).toBe(3500);
    expect(order.items).toHaveLength(2);
    expect(order.items.map((i) => i.unitPriceCents)).toEqual([1000, 500]);

    // Stock decremented.
    expect((await products.findById('p1'))?.stock).toBe(8);
    expect((await products.findById('p2'))?.stock).toBe(1);

    // Cart cleared.
    expect((await carts.findByUser('buyer-1'))?.isEmpty()).toBe(true);

    // Order persisted for the buyer.
    expect(await orders.findByBuyer('buyer-1')).toHaveLength(1);
  });

  it('keeps the price snapshot even if the product price changes afterwards', async () => {
    const product = products.seed(makeProduct({ id: 'p1', priceCents: 1000, stock: 10 }));
    carts.seed('buyer-1', [{ productId: 'p1', quantity: 1, unitPriceCents: 1000 }]);

    const order = await useCase.execute('buyer-1');
    product.changePrice(9999);

    expect(order.items[0]?.unitPriceCents).toBe(1000);
    expect(order.totalCents).toBe(1000);
  });
});
