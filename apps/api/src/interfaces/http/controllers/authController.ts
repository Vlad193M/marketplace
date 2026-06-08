import type { Request, Response } from 'express';
import type { AppContainer } from '../container.js';
import { toUserDto } from '../presenters.js';

/** Auth endpoints. Both register and login return the same `{ token, user }`
 * shape; the token is issued here from the authenticated principal — a
 * transport concern, kept out of the use-cases. */
export function createAuthController(c: AppContainer) {
  return {
    register: async (req: Request, res: Response) => {
      const user = await c.registerUser.execute(req.body);
      const token = c.tokenService.sign({ sub: user.id, role: user.role });
      res.status(201).json({ token, user: toUserDto(user) });
    },

    login: async (req: Request, res: Response) => {
      const user = await c.loginUser.execute(req.body);
      const token = c.tokenService.sign({ sub: user.id, role: user.role });
      res.json({ token, user: toUserDto(user) });
    },
  };
}
