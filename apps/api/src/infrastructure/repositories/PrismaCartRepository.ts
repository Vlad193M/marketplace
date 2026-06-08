import type { ICartRepository } from '../../application/ports/ICartRepository.js';
import { Cart } from '../../domain/entities/Cart.js';
import { CartItem } from '../../domain/entities/CartItem.js';
import type { PrismaClientLike } from '../prisma.js';

/** Prisma-backed ICartRepository.
 *
 * The DB CartItem stores only productId + quantity; the unit price is *not*
 * persisted on the cart (it lives on Product and is only snapshotted onto an
 * OrderItem at checkout). So on load we join the product to hydrate the live
 * `unitPriceCents`, and on save we persist only quantities. */
export class PrismaCartRepository implements ICartRepository {
  constructor(private readonly db: PrismaClientLike) {}

  async findByUser(userId: string): Promise<Cart | null> {
    const row = await this.db.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });
    if (!row) {
      return null;
    }
    return Cart.fromPersistence({
      id: row.id,
      userId: row.userId,
      items: row.items.map(
        (item) =>
          new CartItem({
            productId: item.productId,
            quantity: item.quantity,
            unitPriceCents: item.product.priceCents,
          }),
      ),
    });
  }

  async save(cart: Cart): Promise<void> {
    // Ensure the cart row exists, then reconcile its lines. Replacing the line
    // set wholesale (delete-all + recreate) keeps the mapping trivial and
    // correct for a cart of this size; it runs on `db`, which may be a
    // transaction client.
    await this.db.cart.upsert({
      where: { userId: cart.userId },
      create: { id: cart.id, userId: cart.userId },
      update: {},
    });
    await this.db.cartItem.deleteMany({ where: { cartId: cart.id } });
    if (cart.items.length > 0) {
      await this.db.cartItem.createMany({
        data: cart.items.map((item) => ({
          cartId: cart.id,
          productId: item.productId,
          quantity: item.quantity,
        })),
      });
    }
  }

  async clear(userId: string): Promise<void> {
    const cart = await this.db.cart.findUnique({ where: { userId } });
    if (cart) {
      await this.db.cartItem.deleteMany({ where: { cartId: cart.id } });
    }
  }
}
