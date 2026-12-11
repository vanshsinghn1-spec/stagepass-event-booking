import express, { Express } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { IClock } from './domain/ports/IClock';
import { SystemClock } from './utils/SystemClock';
import { PrismaUserRepository } from './repositories/PrismaUserRepository';
import { PrismaEventRepository } from './repositories/PrismaEventRepository';
import { PrismaBookingRepository } from './repositories/PrismaBookingRepository';
import { BcryptPasswordHasher } from './security/BcryptPasswordHasher';
import { JwtTokenService } from './security/JwtTokenService';
import { AuthService } from './services/AuthService';
import { EventService } from './services/EventService';
import { BookingService } from './services/BookingService';
import { AuthController } from './api/controllers/AuthController';
import { EventController } from './api/controllers/EventController';
import { BookingController } from './api/controllers/BookingController';
import { createAuthMiddleware } from './api/middleware/authMiddleware';
import { createAuthRoutes } from './api/routes/authRoutes';
import { createEventRoutes } from './api/routes/eventRoutes';
import { createBookingRoutes } from './api/routes/bookingRoutes';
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
  const eventRepository = new PrismaEventRepository(prisma);
  const bookingRepository = new PrismaBookingRepository(prisma);

  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(jwtSecret);
  const authenticate = createAuthMiddleware(tokenService);

  const authService = new AuthService(userRepository, passwordHasher, tokenService);
  const eventService = new EventService(eventRepository, clock);
  const bookingService = new BookingService(bookingRepository, clock);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRoutes(authController));
  app.use('/api/events', createEventRoutes(eventController, bookingController, authenticate));
  app.use('/api/bookings', createBookingRoutes(bookingController, authenticate));
  app.use(errorHandler);

  return app;
}
