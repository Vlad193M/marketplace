import { Router, type RequestHandler } from 'express';
import { addToCartSchema, updateCartItemSchema } from '@marketplace/shared';
import type { AppContainer } from '../container.js';
import { createCartController } from '../controllers/cartController.js';
import { injectParams, validate } from '../middleware/index.js';

export function cartRoutes(c: AppContainer, authenticate: RequestHandler): Router {
  const router = Router();
  const ctrl = createCartController(c);

  router.get('/', authenticate, ctrl.get);
  router.post('/items', authenticate, validate(addToCartSchema), ctrl.addItem);
  router.patch(
    '/items/:productId',
    authenticate,
    injectParams('productId'),
    validate(updateCartItemSchema),
    ctrl.updateItem,
  );

  return router;
}
