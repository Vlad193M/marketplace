import type { Request, Response } from 'express';
import type { AppContainer } from '../container.js';
import type { Category } from '../../../domain/entities/Category.js';
import { requireUser } from '../request.js';
import { toProductDto } from '../presenters.js';

/** Product endpoints. Catalog reads are public; writes require a seller and,
 * for update/delete, ownership (enforced in the use-cases). Responses embed the
 * product's category (id + name), resolved here from the categories reference
 * data — purely response shaping, no business logic. */
export function createProductController(c: AppContainer) {
  /** Builds a categoryId -> Category lookup for enriching product responses. */
  const categoriesById = async (): Promise<Map<string, Category>> => {
    const categories = await c.listCategories.execute();
    return new Map(categories.map((category) => [category.id, category]));
  };

  return {
    list: async (req: Request, res: Response) => {
      const categoryId =
        typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
      const [products, byId] = await Promise.all([
        c.listProducts.execute(categoryId ? { categoryId } : undefined),
        categoriesById(),
      ]);
      res.json(products.map((product) => toProductDto(product, byId.get(product.categoryId))));
    },

    create: async (req: Request, res: Response) => {
      const product = await c.createProduct.execute(requireUser(req), req.body);
      const byId = await categoriesById();
      res.status(201).json(toProductDto(product, byId.get(product.categoryId)));
    },

    update: async (req: Request, res: Response) => {
      const id = req.params.id as string;
      const product = await c.updateProduct.execute(requireUser(req), id, req.body);
      const byId = await categoriesById();
      res.json(toProductDto(product, byId.get(product.categoryId)));
    },

    remove: async (req: Request, res: Response) => {
      const id = req.params.id as string;
      await c.deleteProduct.execute(requireUser(req), id);
      res.status(204).send();
    },
  };
}
