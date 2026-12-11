import express, { Express } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { IClock } from './domain/ports/IClock';
import { SystemClock } from './utils/SystemClock';
import { PrismaUserRepository } from './repositories/PrismaUserRepository';
import { BcryptPasswordHasher } from './security/BcryptPasswordHasher';
import { JwtTokenService } from './security/JwtTokenService';
import { AuthService } from './services/AuthService';
import { AuthController } from './api/controllers/AuthController';
import { createAuthRoutes } from './api/routes/authRoutes';
import { errorHandler } from './api/middleware/errorHandler';

export interface AppDependencies {
  prisma: PrismaClient;
  jwtSecret: string;
  clock?: IClock;
}

/**
 * Composition root wiring repositories, services, middleware, and HTTP routes.
 * Accepting dependencies explicitly enables deterministic integration tests.
 */
export function createApp({ prisma, jwtSecret, clock = new SystemClock() }: AppDependencies): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const userRepository = new PrismaUserRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(jwtSecret);
  const authService = new AuthService(userRepository, passwordHasher, tokenService);
  const authController = new AuthController(authService);

  // Keep clock referenced cleanly for upcoming event/booking services.
  void clock;

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));
  app.use(errorHandler);

  return app;
}
