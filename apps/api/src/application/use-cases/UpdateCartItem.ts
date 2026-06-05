import type { UpdateCartItemInput } from '@marketplace/shared';
import { Cart } from '../../domain/entities/Cart.js';
import { OutOfStockError, ProductNotFoundError } from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';
import type { ICartRepository } from '../ports/ICartRepository.js';

/** Changes the quantity of an item already in the cart. A quantity of 0 removes
 * the item; any positive quantity is checked against available stock. */
export class UpdateCartItemUseCase {
  constructor(
    private readonly products: IProductRepository,
    private readonly carts: ICartRepository,
  ) {}

  async execute(buyerId: string, input: UpdateCartItemInput): Promise<Cart> {
    const cart = await this.carts.findByUser(buyerId);
    if (!cart || !cart.findItem(input.productId)) {
      throw new ProductNotFoundError(input.productId);
    }

    if (input.quantity === 0) {
      cart.removeItem(input.productId);
      await this.carts.save(cart);
      return cart;
    }

    const product = await this.products.findById(input.productId);
    if (!product) {
      throw new ProductNotFoundError(input.productId);
    }
    if (input.quantity > product.stock) {
      throw new OutOfStockError(product.id, product.stock, input.quantity);
    }

    cart.setItemQuantity(input.productId, input.quantity);
    await this.carts.save(cart);
    return cart;
  }
}
