import { describe, it, expect } from 'vitest';
import { Product } from '../../../src/domain/entities/Product.js';
import { OutOfStockError, ValidationError } from '../../../src/domain/errors/index.js';
import { makeProduct } from '../in-memory/index.js';

describe('Product entity', () => {
  describe('create invariants', () => {
    it('rejects a price of 0', () => {
      expect(() => makeProduct({ priceCents: 0 })).toThrow(ValidationError);
    });

    it('rejects a negative price', () => {
      expect(() => makeProduct({ priceCents: -100 })).toThrow(ValidationError);
    });

    it('rejects a non-integer price', () => {
      expect(() => makeProduct({ priceCents: 9.99 })).toThrow(ValidationError);
    });

    it('rejects negative stock', () => {
      expect(() => makeProduct({ stock: -1 })).toThrow(ValidationError);
    });

    it('allows zero stock', () => {
      expect(() => makeProduct({ stock: 0 })).not.toThrow();
    });
  });

  describe('decreaseStock', () => {
    it('reduces stock by the given quantity', () => {
      const product = makeProduct({ stock: 10 });
      product.decreaseStock(3);
      expect(product.stock).toBe(7);
    });

    it('throws OutOfStockError when quantity exceeds stock', () => {
      const product = makeProduct({ stock: 2 });
      expect(() => product.decreaseStock(5)).toThrow(OutOfStockError);
      // stock is unchanged after a failed decrement
      expect(product.stock).toBe(2);
    });

    it('throws ValidationError for a non-positive quantity', () => {
      const product = makeProduct({ stock: 5 });
      expect(() => product.decreaseStock(0)).toThrow(ValidationError);
    });
  });

  describe('ownedBy', () => {
    it('is true only for the seller that owns the product', () => {
      const product = makeProduct({ sellerId: 'seller-1' });
      expect(product.ownedBy('seller-1')).toBe(true);
      expect(product.ownedBy('seller-2')).toBe(false);
    });
  });

  describe('setters enforce invariants', () => {
    it('rejects changing price to 0', () => {
      const product = makeProduct();
      expect(() => product.changePrice(0)).toThrow(ValidationError);
    });

    it('rejects changing stock to a negative value', () => {
      const product = makeProduct();
      expect(() => product.changeStock(-5)).toThrow(ValidationError);
    });

    it('applies valid updates', () => {
      const product = makeProduct();
      product.changePrice(2500);
      product.changeStock(7);
      product.rename('New Title');
      expect(product.priceCents).toBe(2500);
      expect(product.stock).toBe(7);
      expect(product.title).toBe('New Title');
    });
  });
});
