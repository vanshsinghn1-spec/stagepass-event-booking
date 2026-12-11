import { Prisma, PrismaClient } from '@prisma/client';
import { Event } from '../domain/entities/Event';
import {
  CreateEventInput,
  EventSearchFilters,
  IEventRepository,
  UpdateEventInput
} from '../domain/ports/IEventRepository';
import { mapPrismaEvent } from './mappers';

/** Prisma/SQLite persistence adapter for Event records. */
export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Event | null> {
    const record = await this.prisma.event.findUnique({ where: { id } });
    return record ? mapPrismaEvent(record) : null;
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    const record = await this.prisma.event.findUnique({ where: { eventCode } });
    return record ? mapPrismaEvent(record) : null;
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    const records = await this.prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' }
    });
    return records.map(mapPrismaEvent);
  }

  async search(filters: EventSearchFilters): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue };
    }
    if (filters.category) {
      where.category = { equals: filters.category };
    }
    if (filters.startDate || filters.endDate) {
      where.dateTime = {
        ...(filters.startDate ? { gte: filters.startDate } : {}),
        ...(filters.endDate ? { lte: filters.endDate } : {})
      };
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {})
      };
    }

    const records = await this.prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' }
    });
    return records.map(mapPrismaEvent);
  }

  async create(input: CreateEventInput): Promise<Event> {
    const record = await this.prisma.event.create({ data: input });
    return mapPrismaEvent(record);
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const record = await this.prisma.event.update({
      where: { id },
      data: input
    });
    return mapPrismaEvent(record);
  }

  async deleteIfNoConfirmedBookings(
    id: string
  ): Promise<'DELETED' | 'NOT_FOUND' | 'HAS_CONFIRMED_BOOKINGS'> {
    return this.prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id } });
      if (!event) {
        return 'NOT_FOUND';
      }

      const confirmedCount = await tx.booking.count({
        where: { eventId: id, status: 'CONFIRMED' }
      });
      if (confirmedCount > 0) {
        return 'HAS_CONFIRMED_BOOKINGS';
      }

      await tx.booking.deleteMany({ where: { eventId: id } });
      await tx.event.delete({ where: { id } });
      return 'DELETED';
    });
  }

  async addSeats(id: string, seats: number): Promise<Event | null> {
    try {
      const updated = await this.prisma.event.update({
        where: { id },
        data: { seatsAvailable: { increment: seats } }
      });
      return mapPrismaEvent(updated);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null;
      }
      throw error;
    }
  }
}
