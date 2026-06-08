import type { ICategoryRepository } from '../../application/ports/ICategoryRepository.js';
import { Category } from '../../domain/entities/Category.js';
import type { PrismaClientLike } from '../prisma.js';

/** Prisma-backed ICategoryRepository. */
export class PrismaCategoryRepository implements ICategoryRepository {
  constructor(private readonly db: PrismaClientLike) {}

  async findById(id: string): Promise<Category | null> {
    const row = await this.db.category.findUnique({ where: { id } });
    return row ? new Category({ id: row.id, name: row.name }) : null;
  }

  async findAll(): Promise<Category[]> {
    const rows = await this.db.category.findMany({ orderBy: { name: 'asc' } });
    return rows.map((row) => new Category({ id: row.id, name: row.name }));
  }
}
