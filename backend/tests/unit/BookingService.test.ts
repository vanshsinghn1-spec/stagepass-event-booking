import { describe, it, expect, beforeEach } from 'vitest';
import { BookingService } from '../../src/services/BookingService';
import {
  IBookingRepository,
  BookTicketsCommand,
  BookingWithEvent,
  CancelBookingResult
} from '../../src/domain/ports/IBookingRepository';
import { IClock } from '../../src/domain/ports/IClock';
import { Event } from '../../src/domain/entities/Event';
import { Booking } from '../../src/domain/entities/Booking';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError
} from '../../src/domain/errors/DomainError';

class FixedClock implements IClock {
  constructor(public current: Date) {}
  now(): Date {
    return new Date(this.current);
  }
}

class InMemoryBookingRepository implements IBookingRepository {
  public events = new Map<string, Event>();
  public bookings = new Map<string, Booking>();
  private seq = 1;

  async findEventById(eventId: string): Promise<Event | null> {
    return this.events.get(eventId) ?? null;
  }

  async bookTickets(
    cmd: BookTicketsCommand
  ): Promise<{ ok: true; booking: Booking } | { ok: false; reason: 'EVENT_NOT_FOUND' | 'INSUFFICIENT_SEATS' }> {
    const event = this.events.get(cmd.eventId);
    if (!event) {
      return { ok: false, reason: 'EVENT_NOT_FOUND' };
    }
    if (event.seatsAvailable < cmd.tickets) {
      return { ok: false, reason: 'INSUFFICIENT_SEATS' };
    }

    event.seatsAvailable -= cmd.tickets;
    const booking: Booking = {
      id: `bkg-${this.seq++}`,
      userId: cmd.userId,
      eventId: cmd.eventId,
      tickets: cmd.tickets,
      totalPrice: cmd.totalPrice,
      status: 'CONFIRMED',
      bookedAt: cmd.bookedAt
    };
    this.bookings.set(booking.id, booking);
    return { ok: true, booking };
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return Array.from(this.bookings.values())
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime())
      .map((b) => ({
        ...b,
        event: this.events.get(b.eventId)!
      }));
  }

  async findByIdWithEvent(bookingId: string): Promise<BookingWithEvent | null> {
    const booking = this.bookings.get(bookingId);
    if (!booking) {
      return null;
    }
    const event = this.events.get(booking.eventId);
    if (!event) {
      return null;
    }
    return { ...booking, event };
  }

  async cancelBooking(bookingId: string): Promise<CancelBookingResult> {
    const booking = this.bookings.get(bookingId);
    if (!booking) {
      return { ok: false, reason: 'NOT_FOUND' };
    }
    if (booking.status === 'CANCELLED') {
      return { ok: false, reason: 'ALREADY_CANCELLED' };
    }

    const event = this.events.get(booking.eventId)!;
    booking.status = 'CANCELLED';
    event.seatsAvailable += booking.tickets;
    return { ok: true, booking };
  }
}

describe('BookingService', () => {
  const now = new Date('2026-12-12T10:00:00Z');
  let repo: InMemoryBookingRepository;
  let clock: FixedClock;
  let service: BookingService;
  let futureEvent: Event;
  let pastEvent: Event;

  beforeEach(() => {
    repo = new InMemoryBookingRepository();
    clock = new FixedClock(now);
    service = new BookingService(repo, clock);

    futureEvent = {
      id: 'evt-future',
      eventCode: 'CON-1',
      name: 'Symphony Night',
      venue: 'Opera House',
      category: 'concert',
      dateTime: new Date('2026-12-20T19:00:00Z'),
      ticketPrice: 49.5,
      seatsAvailable: 10,
      createdAt: now,
      updatedAt: now
    };
    pastEvent = {
      id: 'evt-past',
      eventCode: 'CON-PAST',
      name: 'Yesterday Gig',
      venue: 'Club',
      category: 'concert',
      dateTime: new Date('2026-12-12T09:59:59Z'),
      ticketPrice: 30,
      seatsAvailable: 10,
      createdAt: now,
      updatedAt: now
    };

    repo.events.set(futureEvent.id, futureEvent);
    repo.events.set(pastEvent.id, pastEvent);
  });

  describe('bookTickets', () => {
    it('books tickets, calculates totalPrice, stores CONFIRMED record, and decreases seatsAvailable', async () => {
      const booking = await service.bookTickets({
        userId: 'user-1',
        eventId: futureEvent.id,
        tickets: 3
      });

      expect(booking.userId).toBe('user-1');
      expect(booking.eventId).toBe(futureEvent.id);
      expect(booking.tickets).toBe(3);
      expect(booking.totalPrice).toBe(148.5);
      expect(booking.status).toBe('CONFIRMED');
      expect(booking.bookedAt).toEqual(now);
      expect(futureEvent.seatsAvailable).toBe(7);
    });

    it('rejects 0, negative, or fractional ticket counts without changing seatsAvailable', async () => {
      await expect(
        service.bookTickets({ userId: 'user-1', eventId: futureEvent.id, tickets: 0 })
      ).rejects.toThrow(ValidationError);

      await expect(
        service.bookTickets({ userId: 'user-1', eventId: futureEvent.id, tickets: -2 })
      ).rejects.toThrow(ValidationError);

      await expect(
        service.bookTickets({ userId: 'user-1', eventId: futureEvent.id, tickets: 1.5 })
      ).rejects.toThrow(ValidationError);

      expect(futureEvent.seatsAvailable).toBe(10);
    });

    it('rejects booking when requested tickets exceed seatsAvailable without changing seats', async () => {
      await expect(
        service.bookTickets({ userId: 'user-1', eventId: futureEvent.id, tickets: 11 })
      ).rejects.toThrow(ConflictError);

      expect(futureEvent.seatsAvailable).toBe(10);
    });

    it('rejects booking for an event whose date and time have already passed', async () => {
      await expect(
        service.bookTickets({ userId: 'user-1', eventId: pastEvent.id, tickets: 1 })
      ).rejects.toThrow(ValidationError);

      expect(pastEvent.seatsAvailable).toBe(10);
    });

    it('throws NotFoundError when event does not exist', async () => {
      await expect(
        service.bookTickets({ userId: 'user-1', eventId: 'missing-evt', tickets: 1 })
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('getUserBookings', () => {
    it('returns only bookings belonging to the requested user', async () => {
      await service.bookTickets({ userId: 'user-1', eventId: futureEvent.id, tickets: 2 });
      await service.bookTickets({ userId: 'user-2', eventId: futureEvent.id, tickets: 1 });

      const user1Bookings = await service.getUserBookings('user-1');
      expect(user1Bookings).toHaveLength(1);
      expect(user1Bookings[0].tickets).toBe(2);
      expect(user1Bookings[0].event.eventCode).toBe('CON-1');
    });
  });

  describe('cancelBooking', () => {
    it('cancels a booking owned by the user before the event starts and restores seats', async () => {
      const booking = await service.bookTickets({
        userId: 'user-1',
        eventId: futureEvent.id,
        tickets: 4
      });
      expect(futureEvent.seatsAvailable).toBe(6);

      const cancelled = await service.cancelBooking('user-1', booking.id);
      expect(cancelled.status).toBe('CANCELLED');
      expect(futureEvent.seatsAvailable).toBe(10);
    });

    it('rejects cancellation by a different user with ForbiddenError', async () => {
      const booking = await service.bookTickets({
        userId: 'user-1',
        eventId: futureEvent.id,
        tickets: 2
      });

      await expect(service.cancelBooking('user-2', booking.id)).rejects.toThrow(ForbiddenError);
      expect(futureEvent.seatsAvailable).toBe(8);
    });

    it('rejects cancelling a booking twice without double-restoring seats', async () => {
      const booking = await service.bookTickets({
        userId: 'user-1',
        eventId: futureEvent.id,
        tickets: 2
      });

      await service.cancelBooking('user-1', booking.id);
      await expect(service.cancelBooking('user-1', booking.id)).rejects.toThrow(ConflictError);
      expect(futureEvent.seatsAvailable).toBe(10);
    });

    it('rejects cancellation once the event has started', async () => {
      const booking = await service.bookTickets({
        userId: 'user-1',
        eventId: futureEvent.id,
        tickets: 2
      });

      clock.current = new Date('2026-12-20T19:00:00Z');
      await expect(service.cancelBooking('user-1', booking.id)).rejects.toThrow(ValidationError);
      expect(futureEvent.seatsAvailable).toBe(8);
    });
  });
});
