import { Booking } from '../domain/entities/Booking';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError
} from '../domain/errors/DomainError';
import { BookingWithEvent, IBookingRepository } from '../domain/ports/IBookingRepository';
import { IClock } from '../domain/ports/IClock';

export interface BookTicketsRequest {
  userId: string;
  eventId: string;
  tickets: number;
}

/**
 * Enforces ticket booking and cancellation business invariants.
 */
export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly clock: IClock
  ) {}

  /**
   * Books one or more tickets for an upcoming event, recording the price snapshot
   * at booking time and decrementing available seats atomically.
   */
  async bookTickets(request: BookTicketsRequest): Promise<Booking> {
    if (!Number.isInteger(request.tickets) || request.tickets < 1) {
      throw new ValidationError('Number of tickets must be a whole number of at least 1');
    }

    const now = this.clock.now();
    const event = await this.bookingRepository.findEventById(request.eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (event.dateTime.getTime() <= now.getTime()) {
      throw new ValidationError('Cannot book tickets for an event that has already started or passed');
    }

    if (request.tickets > event.seatsAvailable) {
      throw new ConflictError(
        `Only ${event.seatsAvailable} seat(s) available for this event`
      );
    }

    // Snapshot ticket price at the moment of booking so future price edits do not alter receipts.
    const totalPrice = Math.round(event.ticketPrice * request.tickets * 100) / 100;

    const result = await this.bookingRepository.bookTickets({
      userId: request.userId,
      eventId: request.eventId,
      tickets: request.tickets,
      totalPrice,
      bookedAt: now
    });

    if (!result.ok) {
      if (result.reason === 'EVENT_NOT_FOUND') {
        throw new NotFoundError('Event not found');
      }
      throw new ConflictError('Insufficient seats available for this event');
    }

    return result.booking;
  }

  /** Returns all bookings created by the specified user. */
  async getUserBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  /**
   * Cancels a confirmed booking owned by the requesting user before the event starts,
   * returning the booked tickets to the event's available seat count.
   */
  async cancelBooking(userId: string, bookingId: string): Promise<Booking> {
    const existing = await this.bookingRepository.findByIdWithEvent(bookingId);
    if (!existing) {
      throw new NotFoundError('Booking not found');
    }

    if (existing.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    if (existing.status === 'CANCELLED') {
      throw new ConflictError('Booking has already been cancelled');
    }

    if (existing.event.dateTime.getTime() <= this.clock.now().getTime()) {
      throw new ValidationError('Cannot cancel a booking after the event has started');
    }

    const cancelled = await this.bookingRepository.cancelBooking(bookingId);
    if (!cancelled.ok) {
      if (cancelled.reason === 'NOT_FOUND') {
        throw new NotFoundError('Booking not found');
      }
      throw new ConflictError('Booking has already been cancelled');
    }

    return cancelled.booking;
  }
}
