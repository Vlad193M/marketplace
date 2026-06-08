import { Router, type RequestHandler } from 'express';
import { createProductSchema, updateProductSchema } from '@marketplace/shared';
import type { AppContainer } from '../container.js';
import { createProductController } from '../controllers/productController.js';
import { requireRole, validate } from '../middleware/index.js';

export function productRoutes(c: AppContainer, authenticate: RequestHandler): Router {
  const router = Router();
  const ctrl = createProductController(c);

  // Public catalog.
  router.get('/', ctrl.list);

  // Seller-only writes; update/delete additionally check ownership in the use-case.
  router.post('/', authenticate, requireRole('SELLER'), validate(createProductSchema), ctrl.create);
  router.put(
    '/:id',
    authenticate,
    requireRole('SELLER'),
    validate(updateProductSchema),
    ctrl.update,
  );
  router.delete('/:id', authenticate, requireRole('SELLER'), ctrl.remove);

  return router;
}
