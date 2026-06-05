import { describe, it, expect } from 'vitest';
import { User } from '../../../src/domain/entities/User.js';
import { Category } from '../../../src/domain/entities/Category.js';
import { Product } from '../../../src/domain/entities/Product.js';
import { Cart } from '../../../src/domain/entities/Cart.js';
import { CartItem } from '../../../src/domain/entities/CartItem.js';
import { Order } from '../../../src/domain/entities/Order.js';
import { OrderItem } from '../../../src/domain/entities/OrderItem.js';

// Covers the `fromPersistence` hydration paths the infrastructure layer will use
// in Phase 3 to rebuild entities from database rows, plus remaining getters.
describe('entity reconstitution from persistence', () => {
  it('rehydrates a User with all fields and role helpers intact', () => {
    const user = User.fromPersistence({
      id: 'u1',
      email: 'u@test.dev',
      name: 'U',
      password: 'hashed',
      role: 'SELLER',
    });
    expect(user.id).toBe('u1');
    expect(user.name).toBe('U');
    expect(user.password).toBe('hashed');
    expect(user.isSeller()).toBe(true);
  });

  it('exposes Category id and name', () => {
    const category = new Category({ id: 'c1', name: 'Books' });
    expect(category.id).toBe('c1');
    expect(category.name).toBe('Books');
  });

  it('rehydrates a Product preserving every field', () => {
    const product = Product.fromPersistence({
      id: 'p1',
      title: 'T',
      description: 'D',
      priceCents: 1234,
      stock: 7,
      sellerId: 's1',
      categoryId: 'c1',
    });
    expect(product.description).toBe('D');
    expect(product.categoryId).toBe('c1');
    expect(product.hasStockFor(7)).toBe(true);
    expect(product.hasStockFor(8)).toBe(false);
  });

  it('rehydrates a Cart with its items and total', () => {
    const cart = Cart.fromPersistence({
      id: 'cart1',
      userId: 'buyer-1',
      items: [new CartItem({ productId: 'p1', quantity: 2, unitPriceCents: 1000 })],
    });
    expect(cart.id).toBe('cart1');
    expect(cart.userId).toBe('buyer-1');
    expect(cart.totalCents).toBe(2000);
  });

  it('rehydrates an Order with its snapshotted items', () => {
    const order = Order.fromPersistence({
      id: 'o1',
      buyerId: 'buyer-1',
      items: [OrderItem.fromPersistence({ productId: 'p1', quantity: 3, unitPriceCents: 500 })],
      totalCents: 1500,
      status: 'PAID',
      createdAt: new Date('2026-01-01T00:00:00Z'),
    });
    expect(order.id).toBe('o1');
    expect(order.status).toBe('PAID');
    expect(order.totalCents).toBe(1500);
    expect(order.items[0]?.productId).toBe('p1');
    expect(order.createdAt.getUTCFullYear()).toBe(2026);
  });
});
