import type { ICartRepository } from '../../../src/application/ports/ICartRepository.js';
import { Cart } from '../../../src/domain/entities/Cart.js';
import { CartItem } from '../../../src/domain/entities/CartItem.js';

/** In-memory ICartRepository for unit tests, keyed by userId. */
export class InMemoryCartRepository implements ICartRepository {
  private readonly carts = new Map<string, Cart>();

  async findByUser(userId: string): Promise<Cart | null> {
    return this.carts.get(userId) ?? null;
  }

  async save(cart: Cart): Promise<void> {
    this.carts.set(cart.userId, cart);
  }

  async clear(userId: string): Promise<void> {
    const cart = this.carts.get(userId);
    if (cart) {
      cart.clear();
    }
  }

  /** Test helper: preloads a cart for a user from raw line data. */
  seed(
    userId: string,
    items: { productId: string; quantity: number; unitPriceCents: number }[],
  ): Cart {
    const cart = Cart.create({
      userId,
      items: items.map((item) => new CartItem(item)),
    });
    this.carts.set(userId, cart);
    return cart;
  }
}
