import { Response } from 'express';
import { UnauthorizedError } from '../../domain/errors/DomainError';
import { BookingService } from '../../services/BookingService';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { bookTicketsSchema } from '../validators/bookingValidators';

/** HTTP adapter for ticket booking and cancellation endpoints. */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const userId = this.requireUserId(req);
    const { tickets } = bookTicketsSchema.parse(req.body);
    const booking = await this.bookingService.bookTickets({
      userId,
      eventId: String(req.params.id),
      tickets
    });
    res.status(201).json(booking);
  };

  getMyBookings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const userId = this.requireUserId(req);
    const bookings = await this.bookingService.getUserBookings(userId);
    res.status(200).json(bookings);
  };

  cancel = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const userId = this.requireUserId(req);
    const cancelled = await this.bookingService.cancelBooking(userId, String(req.params.id));
    res.status(200).json(cancelled);
  };

  private requireUserId(req: AuthenticatedRequest): string {
    if (!req.user?.sub) {
      throw new UnauthorizedError('Authentication required');
    }
    return req.user.sub;
  }
}
