import type { Request, Response } from 'express';
import type { AppContainer } from '../container.js';
import { requireUser } from '../request.js';
import { toCartDto } from '../presenters.js';

/** Cart endpoints, all scoped to the authenticated buyer. */
export function createCartController(c: AppContainer) {
  return {
    get: async (req: Request, res: Response) => {
      const cart = await c.getCart.execute(requireUser(req).id);
      res.json(toCartDto(cart));
    },

    addItem: async (req: Request, res: Response) => {
      const cart = await c.addToCart.execute(requireUser(req).id, req.body);
      res.status(201).json(toCartDto(cart));
    },

    updateItem: async (req: Request, res: Response) => {
      const cart = await c.updateCartItem.execute(requireUser(req).id, req.body);
      res.json(toCartDto(cart));
    },
  };
}
