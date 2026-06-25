import type { IProductImageRepository } from '../../application/ports/IProductImageRepository.js';
import { ProductImage } from '../../domain/entities/ProductImage.js';
import type { PrismaClientLike } from '../prisma.js';

interface ProductImageRow {
  id: string;
  productId: string;
  storageKey: string;
  url: string;
  position: number;
  isCover: boolean;
}

function toDomain(row: ProductImageRow): ProductImage {
  return ProductImage.fromPersistence({
    id: row.id,
    productId: row.productId,
    storageKey: row.storageKey,
    url: row.url,
    position: row.position,
    isCover: row.isCover,
  });
}

/** Prisma-backed IProductImageRepository. */
export class PrismaProductImageRepository implements IProductImageRepository {
  constructor(private readonly db: PrismaClientLike) {}

  async listByProduct(productId: string): Promise<ProductImage[]> {
    const rows = await this.db.productImage.findMany({
      where: { productId },
      orderBy: { position: 'asc' },
    });
    return rows.map(toDomain);
  }

  async listByProductIds(productIds: string[]): Promise<Map<string, ProductImage[]>> {
    const grouped = new Map<string, ProductImage[]>();
    for (const id of productIds) {
      grouped.set(id, []);
    }
    if (productIds.length === 0) {
      return grouped;
    }
    const rows = await this.db.productImage.findMany({
      where: { productId: { in: productIds } },
      orderBy: { position: 'asc' },
    });
    for (const row of rows) {
      const list = grouped.get(row.productId);
      if (list) {
        list.push(toDomain(row));
      }
    }
    return grouped;
  }

  async findById(id: string): Promise<ProductImage | null> {
    const row = await this.db.productImage.findUnique({ where: { id } });
    return row ? toDomain(row) : null;
  }

  async add(image: ProductImage): Promise<void> {
    await this.db.productImage.create({
      data: {
        id: image.id,
        productId: image.productId,
        storageKey: image.storageKey,
        url: image.url,
        position: image.position,
        isCover: image.isCover,
      },
    });
  }

  async saveMany(images: ProductImage[]): Promise<void> {
    await Promise.all(
      images.map((image) =>
        this.db.productImage.update({
          where: { id: image.id },
          data: { position: image.position, isCover: image.isCover },
        }),
      ),
    );
  }

  async delete(id: string): Promise<void> {
    await this.db.productImage.delete({ where: { id } });
  }
}
