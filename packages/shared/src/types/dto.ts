// Response DTO types — the shape of what the API returns. Single source of
// truth for the response contract, shared by the API presenters and the web
// client (which cannot import from apps/api directly). Input/request types live
// in the schema modules alongside their Zod schemas.

/** A user's role. Note ADMIN exists in the system even though it cannot be
 * self-registered (see registerRoleSchema). */
export type Role = 'BUYER' | 'SELLER' | 'ADMIN';

/** Lifecycle status of an order. */
export type OrderStatus = 'PENDING' | 'PAID' | 'SHIPPED' | 'CANCELLED';

/** The authenticated user as returned by the API — never includes the password. */
export interface UserDto {
  id: string;
  email: string;
  name: string;
  role: Role;
}

/** Returned by both /auth/register and /auth/login. */
export interface AuthResponse {
  token: string;
  user: UserDto;
}

export interface CategoryDto {
  id: string;
  name: string;
}

export interface ProductDto {
  id: string;
  title: string;
  description: string;
  /** Price in integer cents. */
  priceCents: number;
  stock: number;
  sellerId: string;
  categoryId: string;
  /** The product's category, or null if it could not be resolved. */
  category: CategoryDto | null;
}

export interface CartItemDto {
  productId: string;
  quantity: number;
  /** Unit price in cents at the time the cart was read. */
  unitPriceCents: number;
  /** quantity * unitPriceCents. */
  lineTotalCents: number;
}

export interface CartDto {
  id: string;
  userId: string;
  items: CartItemDto[];
  totalCents: number;
}

export interface OrderItemDto {
  productId: string;
  quantity: number;
  /** Unit price snapshotted at purchase time. */
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface OrderDto {
  id: string;
  buyerId: string;
  status: OrderStatus;
  totalCents: number;
  /** ISO-8601 timestamp. */
  createdAt: string;
  items: OrderItemDto[];
}
