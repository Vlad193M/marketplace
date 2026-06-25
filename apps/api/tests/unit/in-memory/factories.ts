import { Product } from '../../../src/domain/entities/Product.js';
import { ProductImage } from '../../../src/domain/entities/ProductImage.js';
import { User } from '../../../src/domain/entities/User.js';
import type { Role } from '../../../src/domain/entities/User.js';

/** Builds a User with sensible defaults; override any field via `overrides`. */
export function makeUser(
  overrides: Partial<{
    id: string;
    email: string;
    name: string;
    password: string;
    role: Role;
  }> = {},
): User {
  return User.create({
    id: overrides.id ?? 'user-1',
    email: overrides.email ?? 'user@marketplace.test',
    name: overrides.name ?? 'Test User',
    password: overrides.password ?? 'hashed:secret',
    role: overrides.role ?? 'BUYER',
  });
}

export function makeSeller(overrides: Parameters<typeof makeUser>[0] = {}): User {
  return makeUser({
    id: 'seller-1',
    email: 'seller@marketplace.test',
    ...overrides,
    role: 'SELLER',
  });
}

export function makeBuyer(overrides: Parameters<typeof makeUser>[0] = {}): User {
  return makeUser({ id: 'buyer-1', email: 'buyer@marketplace.test', ...overrides, role: 'BUYER' });
}

/** Builds a Product with sensible defaults; override any field via `overrides`. */
export function makeProduct(
  overrides: Partial<{
    id: string;
    title: string;
    description: string;
    priceCents: number;
    stock: number;
    sellerId: string;
    categoryId: string;
  }> = {},
): Product {
  return Product.create({
    id: overrides.id ?? 'product-1',
    title: overrides.title ?? 'Test Product',
    description: overrides.description ?? 'A product used in tests',
    priceCents: overrides.priceCents ?? 1000,
    stock: overrides.stock ?? 10,
    sellerId: overrides.sellerId ?? 'seller-1',
    categoryId: overrides.categoryId ?? 'category-1',
  });
}

/** Builds a ProductImage with sensible defaults; override any field via `overrides`. */
export function makeProductImage(
  overrides: Partial<{
    id: string;
    productId: string;
    storageKey: string;
    url: string;
    position: number;
    isCover: boolean;
  }> = {},
): ProductImage {
  const id = overrides.id ?? 'image-1';
  return ProductImage.create({
    id,
    productId: overrides.productId ?? 'product-1',
    storageKey: overrides.storageKey ?? `key-${id}`,
    url: overrides.url ?? `/uploads/key-${id}`,
    position: overrides.position ?? 0,
    isCover: overrides.isCover ?? false,
  });
}
