import type { Request, Response } from 'express';
import type { AppContainer } from '../container.js';
import { requireUser } from '../request.js';
import { toOrderDto } from '../presenters.js';

/** Order endpoints. Checkout runs inside a DB transaction (PrismaCheckout);
 * listing returns only the caller's own orders. */
export function createOrderController(c: AppContainer) {
  return {
    checkout: async (req: Request, res: Response) => {
      const order = await c.checkout.execute(requireUser(req).id);
      res.status(201).json(toOrderDto(order));
    },

    list: async (req: Request, res: Response) => {
      const orders = await c.getMyOrders.execute(requireUser(req).id);
      res.json(orders.map(toOrderDto));
    },
  };
}
