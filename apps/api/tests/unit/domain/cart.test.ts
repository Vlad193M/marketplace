import { describe, it, expect } from 'vitest';
import { Cart } from '../../../src/domain/entities/Cart.js';
import { ValidationError } from '../../../src/domain/errors/index.js';

describe('Cart entity', () => {
  it('an empty cart has a total of 0', () => {
    const cart = Cart.createEmpty('buyer-1');
    expect(cart.isEmpty()).toBe(true);
    expect(cart.totalCents).toBe(0);
  });

  it('computes the correct sum across multiple line items', () => {
    const cart = Cart.createEmpty('buyer-1');
    cart.addItem('p1', 2, 1000); // 2000
    cart.addItem('p2', 3, 500); //  1500
    expect(cart.totalCents).toBe(3500);
  });

  it('increments quantity when the same product is added again', () => {
    const cart = Cart.createEmpty('buyer-1');
    cart.addItem('p1', 2, 1000);
    cart.addItem('p1', 1, 1000);
    expect(cart.items).toHaveLength(1);
    expect(cart.findItem('p1')?.quantity).toBe(3);
    expect(cart.totalCents).toBe(3000);
  });

  it('recomputes the total after a quantity change', () => {
    const cart = Cart.createEmpty('buyer-1');
    cart.addItem('p1', 2, 1000);
    cart.setItemQuantity('p1', 5);
    expect(cart.totalCents).toBe(5000);
  });

  it('removes an item when its quantity is set to 0', () => {
    const cart = Cart.createEmpty('buyer-1');
    cart.addItem('p1', 2, 1000);
    cart.addItem('p2', 1, 500);
    cart.setItemQuantity('p1', 0);
    expect(cart.findItem('p1')).toBeUndefined();
    expect(cart.totalCents).toBe(500);
  });

  it('removes an item explicitly', () => {
    const cart = Cart.createEmpty('buyer-1');
    cart.addItem('p1', 2, 1000);
    cart.removeItem('p1');
    expect(cart.isEmpty()).toBe(true);
    expect(cart.totalCents).toBe(0);
  });

  it('clears all items', () => {
    const cart = Cart.createEmpty('buyer-1');
    cart.addItem('p1', 2, 1000);
    cart.addItem('p2', 1, 500);
    cart.clear();
    expect(cart.isEmpty()).toBe(true);
    expect(cart.totalCents).toBe(0);
  });

  it('rejects a non-positive quantity when adding', () => {
    const cart = Cart.createEmpty('buyer-1');
    expect(() => cart.addItem('p1', 0, 1000)).toThrow(ValidationError);
  });
});
