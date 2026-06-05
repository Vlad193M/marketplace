import type { AddToCartInput } from '@marketplace/shared';
import { Cart } from '../../domain/entities/Cart.js';
import { OutOfStockError, ProductNotFoundError } from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';
import type { ICartRepository } from '../ports/ICartRepository.js';

/** Adds a product to the buyer's cart (creating the cart if needed). The
 * resulting quantity may not exceed the product's available stock. */
export class AddToCartUseCase {
  constructor(
    private readonly products: IProductRepository,
    private readonly carts: ICartRepository,
  ) {}

  async execute(buyerId: string, input: AddToCartInput): Promise<Cart> {
    const product = await this.products.findById(input.productId);
    if (!product) {
      throw new ProductNotFoundError(input.productId);
    }

    const cart = (await this.carts.findByUser(buyerId)) ?? Cart.createEmpty(buyerId);

    const alreadyInCart = cart.findItem(input.productId)?.quantity ?? 0;
    const resultingQuantity = alreadyInCart + input.quantity;
    if (resultingQuantity > product.stock) {
      throw new OutOfStockError(product.id, product.stock, resultingQuantity);
    }

    cart.addItem(product.id, input.quantity, product.priceCents);
    await this.carts.save(cart);
    return cart;
  }
}
