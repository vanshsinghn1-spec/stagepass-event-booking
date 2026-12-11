import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/BookingController';
import { EventController } from '../controllers/EventController';
import { requireAdmin } from '../middleware/authMiddleware';

/** Builds protected event routes under /api/events. */
export function createEventRoutes(
  controller: EventController,
  bookingController: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();
  router.use(authenticate);

  // Register static paths before parameterized :id routes.
  router.get('/search', controller.search);
  router.get('/', controller.listUpcoming);

  router.post('/:id/book', bookingController.book);
  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.delete);
  router.post('/:id/add-seats', requireAdmin, controller.addSeats);

  return router;
}
