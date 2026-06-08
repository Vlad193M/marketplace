import type {
  IProductRepository,
  ProductListFilter,
} from '../../application/ports/IProductRepository.js';
import { Product } from '../../domain/entities/Product.js';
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

/** Prisma-backed IProductRepository. */
export class PrismaProductRepository implements IProductRepository {
  constructor(private readonly db: PrismaClientLike) {}

  async findById(id: string): Promise<Product | null> {
    const row = await this.db.product.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async list(filter?: ProductListFilter): Promise<Product[]> {
    const rows = await this.db.product.findMany({
      where: filter?.categoryId ? { categoryId: filter.categoryId } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toDomain);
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
