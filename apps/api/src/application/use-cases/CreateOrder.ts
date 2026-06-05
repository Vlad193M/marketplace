import { Order } from '../../domain/entities/Order.js';
import { OrderItem } from '../../domain/entities/OrderItem.js';
import { EmptyCartError, ProductNotFoundError } from '../../domain/errors/index.js';
import type { IProductRepository } from '../ports/IProductRepository.js';
import type { IOrderRepository } from '../ports/IOrderRepository.js';
import type { ICartRepository } from '../ports/ICartRepository.js';

/**
 * Places an order from the buyer's cart: validates the cart is non-empty,
 * checks every item is still in stock, snapshots prices onto order items,
 * decrements stock, persists the order and clears the cart.
 *
 * ATOMICITY: in Phase 3 the entire body below will be wrapped in a single
 * Prisma interactive transaction in the infrastructure layer, so that stock
 * decrement, order persistence and cart clearing either all commit or all roll
 * back. The logic here is deliberately one linear sequence (load → mutate →
 * save) with no early partial commits, so wrapping it in a transaction boundary
 * is mechanical and requires no restructuring.
 */
export class CreateOrderUseCase {
  constructor(
    private readonly products: IProductRepository,
    private readonly orders: IOrderRepository,
    private readonly carts: ICartRepository,
  ) {}

  async execute(buyerId: string): Promise<Order> {
    const cart = await this.carts.findByUser(buyerId);
    if (!cart || cart.isEmpty()) {
      throw new EmptyCartError();
    }

    const orderItems: OrderItem[] = [];
    for (const item of cart.items) {
      const product = await this.products.findById(item.productId);
      if (!product) {
        throw new ProductNotFoundError(item.productId);
      }
      // Throws OutOfStockError if stock is insufficient.
      product.decreaseStock(item.quantity);
      // Snapshots the unit price at purchase time.
      orderItems.push(OrderItem.create(product, item.quantity));
      await this.products.save(product);
    }

    const order = Order.create(buyerId, orderItems); // computes totalCents
    await this.orders.save(order);
    await this.carts.clear(buyerId);
    return order;
  }
}
