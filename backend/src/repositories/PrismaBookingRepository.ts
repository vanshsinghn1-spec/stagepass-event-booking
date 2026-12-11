import { PrismaClient } from '@prisma/client';
import { Booking } from '../domain/entities/Booking';
import { Event } from '../domain/entities/Event';
import {
  BookTicketsCommand,
  BookingWithEvent,
  CancelBookingResult,
  IBookingRepository
} from '../domain/ports/IBookingRepository';
import { mapPrismaBooking, mapPrismaEvent } from './mappers';

/**
 * Prisma/SQLite persistence adapter for atomic bookings and cancellations.
 */
export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findEventById(eventId: string): Promise<Event | null> {
    const record = await this.prisma.event.findUnique({ where: { id: eventId } });
    return record ? mapPrismaEvent(record) : null;
  }

  async bookTickets(
    cmd: BookTicketsCommand
  ): Promise<
    | { ok: true; booking: Booking }
    | { ok: false; reason: 'EVENT_NOT_FOUND' | 'INSUFFICIENT_SEATS' }
  > {
    return this.prisma.$transaction(async (tx) => {
      // Conditional atomic decrement prevents overselling under concurrent requests.
      const updated = await tx.event.updateMany({
        where: {
          id: cmd.eventId,
          seatsAvailable: { gte: cmd.tickets }
        },
        data: {
          seatsAvailable: { decrement: cmd.tickets }
        }
      });

      if (updated.count === 0) {
        const exists = await tx.event.findUnique({
          where: { id: cmd.eventId },
          select: { id: true }
        });
        return {
          ok: false,
          reason: exists ? 'INSUFFICIENT_SEATS' : 'EVENT_NOT_FOUND'
        };
      }

      const created = await tx.booking.create({
        data: {
          userId: cmd.userId,
          eventId: cmd.eventId,
          tickets: cmd.tickets,
          totalPrice: cmd.totalPrice,
          status: 'CONFIRMED',
          bookedAt: cmd.bookedAt
        }
      });

      return { ok: true, booking: mapPrismaBooking(created) };
    });
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    const records = await this.prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' }
    });

    return records.map((r) => ({
      ...mapPrismaBooking(r),
      event: mapPrismaEvent(r.event)
    }));
  }

  async findByIdWithEvent(bookingId: string): Promise<BookingWithEvent | null> {
    const record = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { event: true }
    });
    if (!record) {
      return null;
    }
    return {
      ...mapPrismaBooking(record),
      event: mapPrismaEvent(record.event)
    };
  }

  async cancelBooking(bookingId: string): Promise<CancelBookingResult> {
    return this.prisma.$transaction(async (tx) => {
      // Conditional status flip prevents double-cancellation seat refunds under concurrency.
      const flipped = await tx.booking.updateMany({
        where: {
          id: bookingId,
          status: 'CONFIRMED'
        },
        data: {
          status: 'CANCELLED'
        }
      });

      if (flipped.count === 0) {
        const existing = await tx.booking.findUnique({
          where: { id: bookingId },
          select: { id: true }
        });
        return {
          ok: false,
          reason: existing ? 'ALREADY_CANCELLED' : 'NOT_FOUND'
        };
      }

      const booking = await tx.booking.findUniqueOrThrow({ where: { id: bookingId } });
      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } }
      });

      return { ok: true, booking: mapPrismaBooking(booking) };
    });
  }
}
