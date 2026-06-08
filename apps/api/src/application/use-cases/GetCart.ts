import { Cart } from '../../domain/entities/Cart.js';
import type { ICartRepository } from '../ports/ICartRepository.js';

/** Returns the caller's cart, or a fresh empty cart if they have none yet. */
export class GetCartUseCase {
  constructor(private readonly carts: ICartRepository) {}

  async execute(userId: string): Promise<Cart> {
    return (await this.carts.findByUser(userId)) ?? Cart.createEmpty(userId);
  }
}
