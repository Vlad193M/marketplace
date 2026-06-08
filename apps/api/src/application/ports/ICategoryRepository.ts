import { Category } from '../../domain/entities/Category.js';

export interface ICategoryRepository {
  findById(id: string): Promise<Category | null>;
  /** Lists all categories (reference data for the catalog filter and the
   * seller product form). */
  findAll(): Promise<Category[]>;
}
