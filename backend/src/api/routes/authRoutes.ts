import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';

/** Builds authentication routes under /api/auth. */
export function createAuthRoutes(controller: AuthController): Router {
  const router = Router();
  router.post('/register', controller.register);
  router.post('/login', controller.login);
  return router;
}
