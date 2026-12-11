import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/BookingController';

/** Builds protected booking routes under /api/bookings. */
export function createBookingRoutes(
  controller: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/me', controller.getMyBookings);
  router.post('/:id/cancel', controller.cancel);

  return router;
}
