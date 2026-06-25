import { DEFAULT_PAGE_SIZE } from '@marketplace/shared';
import type {
  IProductRepository,
  ProductListFilter,
  PaginatedProducts,
} from '../../application/ports/IProductRepository.js';
import { Product } from '../../domain/entities/Product.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { PrismaClientLike } from '../prisma.js';

interface ProductRow {
  id: string;
  title: string;
  description: string;
  priceCents: number;
  stock: number;
  sellerId: string;
  categoryId: string;
}

function toDomain(row: ProductRow): Product {
  return Product.fromPersistence({
    id: row.id,
    title: row.title,
    description: row.description,
    priceCents: row.priceCents,
    stock: row.stock,
    sellerId: row.sellerId,
    categoryId: row.categoryId,
  });
}

/** Translates a catalog filter into a Prisma `where` clause. */
function buildWhere(filter: ProductListFilter): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};

  if (filter.categoryId) {
    where.categoryId = filter.categoryId;
  }
  if (filter.minPriceCents !== undefined || filter.maxPriceCents !== undefined) {
    where.priceCents = {
      ...(filter.minPriceCents !== undefined ? { gte: filter.minPriceCents } : {}),
      ...(filter.maxPriceCents !== undefined ? { lte: filter.maxPriceCents } : {}),
    };
  }
  if (filter.inStock) {
    where.stock = { gt: 0 };
  }
  if (filter.q) {
    // Case-insensitive substring match across title and description.
    where.OR = [
      { title: { contains: filter.q, mode: 'insensitive' } },
      { description: { contains: filter.q, mode: 'insensitive' } },
    ];
  }

  return where;
}

/** Translates the sort option into a Prisma `orderBy` clause. */
function buildOrderBy(filter: ProductListFilter): Prisma.ProductOrderByWithRelationInput {
  switch (filter.sortBy) {
    case 'priceAsc':
      return { priceCents: 'asc' };
    case 'priceDesc':
      return { priceCents: 'desc' };
    case 'newest':
    default:
      return { createdAt: 'desc' };
  }
}

/** Prisma-backed IProductRepository. */
export class PrismaProductRepository implements IProductRepository {
  constructor(private readonly db: PrismaClientLike) {}

  async findById(id: string): Promise<Product | null> {
    const row = await this.db.product.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async list(filter: ProductListFilter = {}): Promise<PaginatedProducts> {
    const page = filter.page ?? 1;
    const pageSize = filter.pageSize ?? DEFAULT_PAGE_SIZE;
    const where = buildWhere(filter);

    // total (for pagination) and the page itself, in one round trip.
    const [total, rows] = await Promise.all([
      this.db.product.count({ where }),
      this.db.product.findMany({
        where,
        orderBy: buildOrderBy(filter),
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return { items: rows.map(toDomain), total, page, pageSize };
  }

  async save(product: Product): Promise<void> {
    const data = {
      title: product.title,
      description: product.description,
      priceCents: product.priceCents,
      stock: product.stock,
      categoryId: product.categoryId,
    };
    // sellerId is immutable, so it is only written on create.
    await this.db.product.upsert({
      where: { id: product.id },
      create: { id: product.id, sellerId: product.sellerId, ...data },
      update: data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.product.delete({ where: { id } });
  }
}
