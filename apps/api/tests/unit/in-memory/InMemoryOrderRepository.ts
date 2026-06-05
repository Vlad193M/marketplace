import type { IOrderRepository } from '../../../src/application/ports/IOrderRepository.js';
import { Order } from '../../../src/domain/entities/Order.js';

/** In-memory IOrderRepository for unit tests. */
export class InMemoryOrderRepository implements IOrderRepository {
  private readonly orders: Order[] = [];

  async save(order: Order): Promise<void> {
    this.orders.push(order);
  }

  async findByBuyer(buyerId: string): Promise<Order[]> {
    return this.orders.filter((order) => order.buyerId === buyerId);
  }

  /** Test helper: preloads an order. */
  seed(order: Order): Order {
    this.orders.push(order);
    return order;
  }
}
