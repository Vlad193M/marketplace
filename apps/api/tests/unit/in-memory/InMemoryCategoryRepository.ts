import type { ICategoryRepository } from '../../../src/application/ports/ICategoryRepository.js';
import { Category } from '../../../src/domain/entities/Category.js';

/** In-memory ICategoryRepository for unit tests. */
export class InMemoryCategoryRepository implements ICategoryRepository {
  private readonly categories = new Map<string, Category>();

  async findById(id: string): Promise<Category | null> {
    return this.categories.get(id) ?? null;
  }

  async findAll(): Promise<Category[]> {
    return [...this.categories.values()];
  }

  /** Test helper: preloads a category (accepts an entity or raw props). */
  seed(category: Category | { id: string; name: string }): Category {
    const entity = category instanceof Category ? category : new Category(category);
    this.categories.set(entity.id, entity);
    return entity;
  }
}
