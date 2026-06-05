import { describe, it, expect } from 'vitest';
import { Order } from '../../../src/domain/entities/Order.js';
import { OrderItem } from '../../../src/domain/entities/OrderItem.js';
import { EmptyCartError, ValidationError } from '../../../src/domain/errors/index.js';
import { makeProduct } from '../in-memory/index.js';

describe('OrderItem entity', () => {
  it('snapshots the product unit price at creation time', () => {
    const product = makeProduct({ priceCents: 1500 });
    const item = OrderItem.create(product, 2);

    expect(item.unitPriceCents).toBe(1500);
    expect(item.lineTotalCents).toBe(3000);

    // A later price change on the product must not affect the snapshot.
    product.changePrice(9999);
    expect(item.unitPriceCents).toBe(1500);
  });

  it('rejects a non-positive quantity', () => {
    const product = makeProduct();
    expect(() => OrderItem.create(product, 0)).toThrow(ValidationError);
  });
});

describe('Order entity', () => {
  it('computes the total from its items', () => {
    const a = OrderItem.create(makeProduct({ id: 'p1', priceCents: 1000 }), 2); // 2000
    const b = OrderItem.create(makeProduct({ id: 'p2', priceCents: 500 }), 3); //  1500
    const order = Order.create('buyer-1', [a, b]);

    expect(order.totalCents).toBe(3500);
    expect(order.status).toBe('PENDING');
    expect(order.buyerId).toBe('buyer-1');
    expect(order.items).toHaveLength(2);
  });

  it('throws EmptyCartError when created with no items', () => {
    expect(() => Order.create('buyer-1', [])).toThrow(EmptyCartError);
  });
});
