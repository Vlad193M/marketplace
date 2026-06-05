import { Order } from '../../domain/entities/Order.js';
import type { IOrderRepository } from '../ports/IOrderRepository.js';

/** Returns the orders belonging to the calling buyer — and only those. */
export class GetMyOrdersUseCase {
  constructor(private readonly orders: IOrderRepository) {}

  async execute(buyerId: string): Promise<Order[]> {
    return this.orders.findByBuyer(buyerId);
  }
}
