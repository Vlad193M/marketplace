import { Category } from '../../domain/entities/Category.js';

export interface ICategoryRepository {
  findById(id: string): Promise<Category | null>;
}
