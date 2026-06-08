import { Category } from '../../domain/entities/Category.js';
import type { ICategoryRepository } from '../ports/ICategoryRepository.js';

/** Lists all categories — reference data for the catalog filter and the seller
 * product form. */
export class ListCategoriesUseCase {
  constructor(private readonly categories: ICategoryRepository) {}

  async execute(): Promise<Category[]> {
    return this.categories.findAll();
  }
}
