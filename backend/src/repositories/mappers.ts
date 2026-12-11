import { Booking as PrismaBooking, Event as PrismaEvent } from '@prisma/client';
import { Booking, BookingStatus } from '../domain/entities/Booking';
import { Event } from '../domain/entities/Event';

/** Maps a Prisma Event row into a pure domain Event entity. */
export function mapPrismaEvent(record: PrismaEvent): Event {
  return {
    id: record.id,
    eventCode: record.eventCode,
    name: record.name,
    venue: record.venue,
    category: record.category,
    dateTime: record.dateTime,
    ticketPrice: record.ticketPrice,
    seatsAvailable: record.seatsAvailable,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  };
}

/** Maps a Prisma Booking row into a pure domain Booking entity. */
export function mapPrismaBooking(record: PrismaBooking): Booking {
  return {
    id: record.id,
    userId: record.userId,
    eventId: record.eventId,
    tickets: record.tickets,
    totalPrice: record.totalPrice,
    status: record.status as BookingStatus,
    bookedAt: record.bookedAt
  };
}
