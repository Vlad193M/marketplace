import { Router, type RequestHandler } from 'express';
import {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
  reorderImagesSchema,
} from '@marketplace/shared';
import type { AppContainer } from '../container.js';
import { createProductController } from '../controllers/productController.js';
import { requireRole, validate, validateQuery, uploadProductImages } from '../middleware/index.js';

export function productRoutes(c: AppContainer, authenticate: RequestHandler): Router {
  const router = Router();
  const ctrl = createProductController(c);

  // Public catalog with search, filters, sort, and pagination.
  router.get('/', validateQuery(productQuerySchema), ctrl.list);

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

  // Image management — seller-only, owner-checked in the use-cases.
  router.post(
    '/:id/images',
    authenticate,
    requireRole('SELLER'),
    uploadProductImages(),
    ctrl.addImages,
  );
  // Reorder before the parameterized routes so "reorder" isn't read as an imageId.
  router.patch(
    '/:id/images/reorder',
    authenticate,
    requireRole('SELLER'),
    validate(reorderImagesSchema),
    ctrl.reorder,
  );
  router.patch('/:id/images/:imageId/cover', authenticate, requireRole('SELLER'), ctrl.setCover);
  router.delete('/:id/images/:imageId', authenticate, requireRole('SELLER'), ctrl.removeImage);

  return router;
}
