import { Booking } from '../entities/Booking';
import { Event } from '../entities/Event';

export interface BookTicketsCommand {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
}

export interface BookingWithEvent extends Booking {
  event: Event;
}

export type CancelBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; reason: 'NOT_FOUND' | 'ALREADY_CANCELLED' };

/** Persistence port for atomic ticket bookings and cancellations. */
export interface IBookingRepository {
  findEventById(eventId: string): Promise<Event | null>;
  bookTickets(
    cmd: BookTicketsCommand
  ): Promise<
    | { ok: true; booking: Booking }
    | { ok: false; reason: 'EVENT_NOT_FOUND' | 'INSUFFICIENT_SEATS' }
  >;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
  findByIdWithEvent(bookingId: string): Promise<BookingWithEvent | null>;
  cancelBooking(bookingId: string): Promise<CancelBookingResult>;
}
