import { describe, it, expect, beforeEach } from 'vitest';
import { GetMyOrdersUseCase } from '../../../src/application/use-cases/GetMyOrders.js';
import { Order } from '../../../src/domain/entities/Order.js';
import { OrderItem } from '../../../src/domain/entities/OrderItem.js';
import { InMemoryOrderRepository, makeProduct } from '../in-memory/index.js';

function makeOrder(buyerId: string): Order {
  return Order.create(buyerId, [OrderItem.create(makeProduct({ priceCents: 1000 }), 1)]);
}

describe('GetMyOrdersUseCase', () => {
  let orders: InMemoryOrderRepository;
  let useCase: GetMyOrdersUseCase;

  beforeEach(() => {
    orders = new InMemoryOrderRepository();
    useCase = new GetMyOrdersUseCase(orders);
  });

  it('returns only the calling buyer orders', async () => {
    orders.seed(makeOrder('buyer-1'));
    orders.seed(makeOrder('buyer-1'));
    orders.seed(makeOrder('buyer-2'));

    const result = await useCase.execute('buyer-1');

    expect(result).toHaveLength(2);
    expect(result.every((order) => order.buyerId === 'buyer-1')).toBe(true);
  });

  it('returns an empty list when the buyer has no orders', async () => {
    orders.seed(makeOrder('someone-else'));
    const result = await useCase.execute('buyer-1');
    expect(result).toEqual([]);
  });
});
