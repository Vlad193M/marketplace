import { CreateOrderUseCase } from '../../application/use-cases/index.js';
import type { Order } from '../../domain/entities/Order.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import {
  PrismaProductRepository,
  PrismaOrderRepository,
  PrismaCartRepository,
} from '../repositories/index.js';

/**
 * Atomicity strategy for checkout — a transaction-scoped unit of work.
 *
 * `CreateOrderUseCase` performs a linear sequence: load cart → for each line,
 * decrement product stock and snapshot its price → persist the order → clear
 * the cart. For that to be all-or-nothing, every one of those writes must hit
 * the *same* transaction.
 *
 * Rather than leak a transaction handle into the application/domain layers (a
 * `tx` parameter on ports would do exactly that), we open the transaction here,
 * in infrastructure, and build a fresh set of repositories bound to the
 * transactional client `tx`. The use-case is then constructed with those
 * tx-bound repos and run untouched. If anything inside throws — e.g.
 * `OutOfStockError` from `decreaseStock` — `prisma.$transaction` rolls the
 * whole thing back, so a failed checkout leaves no partial stock decrement,
 * orphan order, or half-cleared cart.
 *
 * The use-case, ports and the InMemory repos used by the unit tests all stay
 * completely unchanged; the transaction boundary lives entirely in this file.
 */
export class PrismaCheckout {
  constructor(private readonly prisma: PrismaClient) {}

  async execute(buyerId: string): Promise<Order> {
    return this.prisma.$transaction(async (tx) => {
      const products = new PrismaProductRepository(tx);
      const orders = new PrismaOrderRepository(tx);
      const carts = new PrismaCartRepository(tx);
      const useCase = new CreateOrderUseCase(products, orders, carts);
      return useCase.execute(buyerId);
    });
  }
}
