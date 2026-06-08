import type { IOrderRepository } from '../../application/ports/IOrderRepository.js';
import { Order } from '../../domain/entities/Order.js';
import type { OrderStatus } from '../../domain/entities/Order.js';
import { OrderItem } from '../../domain/entities/OrderItem.js';
import type { PrismaClientLike } from '../prisma.js';

/** Prisma-backed IOrderRepository. */
export class PrismaOrderRepository implements IOrderRepository {
  constructor(private readonly db: PrismaClientLike) {}

  async save(order: Order): Promise<void> {
    // Orders are immutable once placed, so a plain create (with nested item
    // creation) is enough — no upsert needed.
    await this.db.order.create({
      data: {
        id: order.id,
        buyerId: order.buyerId,
        status: order.status,
        totalCents: order.totalCents,
        createdAt: order.createdAt,
        items: {
          create: order.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPriceCents: item.unitPriceCents,
          })),
        },
      },
    });
  }

  async findByBuyer(buyerId: string): Promise<Order[]> {
    const rows = await this.db.order.findMany({
      where: { buyerId },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) =>
      Order.fromPersistence({
        id: row.id,
        buyerId: row.buyerId,
        status: row.status as OrderStatus,
        totalCents: row.totalCents,
        createdAt: row.createdAt,
        items: row.items.map((item) =>
          OrderItem.fromPersistence({
            productId: item.productId,
            quantity: item.quantity,
            unitPriceCents: item.unitPriceCents,
          }),
        ),
      }),
    );
  }
}
