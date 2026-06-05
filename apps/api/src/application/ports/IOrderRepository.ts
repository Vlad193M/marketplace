import { Order } from '../../domain/entities/Order.js';

export interface IOrderRepository {
  save(order: Order): Promise<void>;
  /** Returns all orders placed by a given buyer. */
  findByBuyer(buyerId: string): Promise<Order[]>;
}
