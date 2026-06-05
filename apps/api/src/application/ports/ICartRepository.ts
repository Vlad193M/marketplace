import { Cart } from '../../domain/entities/Cart.js';

export interface ICartRepository {
  findByUser(userId: string): Promise<Cart | null>;
  save(cart: Cart): Promise<void>;
  /** Empties the user's cart (removes all items). */
  clear(userId: string): Promise<void>;
}
