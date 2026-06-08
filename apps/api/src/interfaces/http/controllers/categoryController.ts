import type { Request, Response } from 'express';
import type { AppContainer } from '../container.js';
import { toCategoryDto } from '../presenters.js';

/** Category endpoints. Read-only reference data, public like the catalog. */
export function createCategoryController(c: AppContainer) {
  return {
    list: async (_req: Request, res: Response) => {
      const categories = await c.listCategories.execute();
      res.json(categories.map(toCategoryDto));
    },
  };
}
