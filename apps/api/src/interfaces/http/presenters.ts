import type {
  UserDto,
  ProductDto,
  ProductImageDto,
  CategoryDto,
  CartDto,
  OrderDto,
} from '@marketplace/shared';
import type { User } from '../../domain/entities/User.js';
import type { Product } from '../../domain/entities/Product.js';
import type { ProductImage } from '../../domain/entities/ProductImage.js';
import type { Category } from '../../domain/entities/Category.js';
import type { Cart } from '../../domain/entities/Cart.js';
import type { Order } from '../../domain/entities/Order.js';

// Presenters map domain entities to plain JSON response shapes. They are the
// single place that decides what leaves the API — most importantly, the user's
// password hash is never serialized. The return types are pinned to the shared
// DTOs so the response contract stays in sync with the web client.

export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

export function toCategoryDto(category: Category): CategoryDto {
  return {
    id: category.id,
    name: category.name,
  };
}

export function toProductImageDto(image: ProductImage): ProductImageDto {
  return {
    id: image.id,
    url: image.url,
    position: image.position,
    isCover: image.isCover,
  };
}

export function toProductDto(
  product: Product,
  category?: Category | null,
  images: ProductImage[] = [],
): ProductDto {
  const sorted = [...images].sort((a, b) => a.position - b.position);
  // Prefer the flagged cover; fall back to the first image so the catalog always
  // has something to show when at least one image exists.
  const cover = sorted.find((image) => image.isCover) ?? sorted[0] ?? null;
  return {
    id: product.id,
    title: product.title,
    description: product.description,
    priceCents: product.priceCents,
    stock: product.stock,
    sellerId: product.sellerId,
    categoryId: product.categoryId,
    category: category ? toCategoryDto(category) : null,
    images: sorted.map(toProductImageDto),
    coverImageUrl: cover ? cover.url : null,
  };
}

export function toCartDto(cart: Cart): CartDto {
  return {
    id: cart.id,
    userId: cart.userId,
    items: cart.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.lineTotalCents,
    })),
    totalCents: cart.totalCents,
  };
}

export function toOrderDto(order: Order): OrderDto {
  return {
    id: order.id,
    buyerId: order.buyerId,
    status: order.status,
    totalCents: order.totalCents,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
      lineTotalCents: item.lineTotalCents,
    })),
  };
}
