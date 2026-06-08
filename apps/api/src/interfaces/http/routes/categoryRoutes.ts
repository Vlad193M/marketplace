import { Router } from 'express';
import type { AppContainer } from '../container.js';
import { createCategoryController } from '../controllers/categoryController.js';

export function categoryRoutes(c: AppContainer): Router {
  const router = Router();
  const ctrl = createCategoryController(c);

  // Public reference data for the catalog filter and the seller product form.
  router.get('/', ctrl.list);

  return router;
}
