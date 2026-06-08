import { Router } from 'express';
import { registerSchema, loginSchema } from '@marketplace/shared';
import type { AppContainer } from '../container.js';
import { createAuthController } from '../controllers/authController.js';
import { validate } from '../middleware/index.js';

export function authRoutes(c: AppContainer): Router {
  const router = Router();
  const ctrl = createAuthController(c);

  router.post('/register', validate(registerSchema), ctrl.register);
  router.post('/login', validate(loginSchema), ctrl.login);

  return router;
}
