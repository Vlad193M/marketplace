import { Router, type RequestHandler } from 'express';
import type { AppContainer } from '../container.js';
import { createOrderController } from '../controllers/orderController.js';

export function orderRoutes(c: AppContainer, authenticate: RequestHandler): Router {
  const router = Router();
  const ctrl = createOrderController(c);

  router.post('/', authenticate, ctrl.checkout);
  router.get('/', authenticate, ctrl.list);

  return router;
}
