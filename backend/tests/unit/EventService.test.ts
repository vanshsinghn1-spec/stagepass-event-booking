import { describe, it, expect, beforeEach } from 'vitest';
import { EventService } from '../../src/services/EventService';
import { IEventRepository, CreateEventInput, UpdateEventInput, EventSearchFilters } from '../../src/domain/ports/IEventRepository';
import { IClock } from '../../src/domain/ports/IClock';
import { Event } from '../../src/domain/entities/Event';
import { ConflictError, NotFoundError, ValidationError } from '../../src/domain/errors/DomainError';

class FixedClock implements IClock {
  constructor(private current: Date) {}
  now(): Date {
    return new Date(this.current);
  }
}

class InMemoryEventRepository implements IEventRepository {
  public events: Event[] = [];
  public confirmedEventIds = new Set<string>();
  private seq = 1;

  async findById(id: string): Promise<Event | null> {
    return this.events.find((e) => e.id === id) ?? null;
  }

  async findByEventCode(eventCode: string): Promise<Event | null> {
    return this.events.find((e) => e.eventCode === eventCode) ?? null;
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    return this.events
      .filter((e) => e.dateTime.getTime() > now.getTime())
      .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());
  }

  async search(filters: EventSearchFilters): Promise<Event[]> {
    return this.events
      .filter((e) => {
        if (filters.name && !e.name.toLowerCase().includes(filters.name.toLowerCase())) {
          return false;
        }
        if (filters.venue && !e.venue.toLowerCase().includes(filters.venue.toLowerCase())) {
          return false;
        }
        if (filters.category && e.category.toLowerCase() !== filters.category.toLowerCase()) {
          return false;
        }
        if (filters.startDate && e.dateTime < filters.startDate) {
          return false;
        }
        if (filters.endDate && e.dateTime > filters.endDate) {
          return false;
        }
        if (filters.minPrice !== undefined && e.ticketPrice < filters.minPrice) {
          return false;
        }
        if (filters.maxPrice !== undefined && e.ticketPrice > filters.maxPrice) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());
  }

  async create(input: CreateEventInput): Promise<Event> {
    const event: Event = {
      id: `evt-${this.seq++}`,
      ...input,
      createdAt: new Date('2026-12-12T00:00:00Z'),
      updatedAt: new Date('2026-12-12T00:00:00Z')
    };
    this.events.push(event);
    return event;
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const index = this.events.findIndex((e) => e.id === id);
    if (index === -1) {
      throw new NotFoundError('Event not found');
    }
    const updated: Event = {
      ...this.events[index],
      ...input,
      updatedAt: new Date('2026-12-12T01:00:00Z')
    };
    this.events[index] = updated;
    return updated;
  }

  async deleteIfNoConfirmedBookings(id: string): Promise<'DELETED' | 'NOT_FOUND' | 'HAS_CONFIRMED_BOOKINGS'> {
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) {
      return 'NOT_FOUND';
    }
    if (this.confirmedEventIds.has(id)) {
      return 'HAS_CONFIRMED_BOOKINGS';
    }
    this.events.splice(idx, 1);
    return 'DELETED';
  }

  async addSeats(id: string, seats: number): Promise<Event | null> {
    const event = this.events.find((e) => e.id === id);
    if (!event) {
      return null;
    }
    event.seatsAvailable += seats;
    return event;
  }
}

describe('EventService', () => {
  const now = new Date('2026-12-12T10:00:00Z');
  let repo: InMemoryEventRepository;
  let clock: FixedClock;
  let service: EventService;

  beforeEach(() => {
    repo = new InMemoryEventRepository();
    clock = new FixedClock(now);
    service = new EventService(repo, clock);
  });

  describe('createEvent', () => {
    it('creates an event with normalized eventCode and category', async () => {
      const event = await service.createEvent({
        eventCode: '  con-101 ',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'Concert',
        dateTime: new Date('2026-12-20T19:00:00Z'),
        ticketPrice: 50,
        seatsAvailable: 100
      });

      expect(event.eventCode).toBe('CON-101');
      expect(event.category).toBe('concert');
      expect(event.seatsAvailable).toBe(100);
    });

    it('rejects duplicate eventCode with ConflictError', async () => {
      await service.createEvent({
        eventCode: 'CON-101',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'concert',
        dateTime: new Date('2026-12-20T19:00:00Z'),
        ticketPrice: 50,
        seatsAvailable: 100
      });

      await expect(
        service.createEvent({
          eventCode: 'con-101',
          name: 'Another Show',
          venue: 'Arena',
          category: 'concert',
          dateTime: new Date('2026-12-25T19:00:00Z'),
          ticketPrice: 60,
          seatsAvailable: 50
        })
      ).rejects.toThrow(ConflictError);
    });

    it('rejects negative ticket price or negative seats', async () => {
      await expect(
        service.createEvent({
          eventCode: 'CON-102',
          name: 'Invalid Price',
          venue: 'Arena',
          category: 'concert',
          dateTime: new Date('2026-12-20T19:00:00Z'),
          ticketPrice: -10,
          seatsAvailable: 10
        })
      ).rejects.toThrow(ValidationError);

      await expect(
        service.createEvent({
          eventCode: 'CON-103',
          name: 'Invalid Seats',
          venue: 'Arena',
          category: 'concert',
          dateTime: new Date('2026-12-20T19:00:00Z'),
          ticketPrice: 20,
          seatsAvailable: -1
        })
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('listUpcomingEvents', () => {
    it('returns only events strictly after the current clock time sorted ascending', async () => {
      await repo.create({
        eventCode: 'PAST-1',
        name: 'Past Event',
        venue: 'Hall A',
        category: 'concert',
        dateTime: new Date('2026-12-12T09:00:00Z'),
        ticketPrice: 30,
        seatsAvailable: 20
      });
      await repo.create({
        eventCode: 'FUT-2',
        name: 'Later Event',
        venue: 'Hall B',
        category: 'conference',
        dateTime: new Date('2026-12-25T12:00:00Z'),
        ticketPrice: 90,
        seatsAvailable: 40
      });
      await repo.create({
        eventCode: 'FUT-1',
        name: 'Sooner Event',
        venue: 'Hall C',
        category: 'sports',
        dateTime: new Date('2026-12-15T12:00:00Z'),
        ticketPrice: 45,
        seatsAvailable: 15
      });

      const upcoming = await service.listUpcomingEvents();
      expect(upcoming.map((e) => e.eventCode)).toEqual(['FUT-1', 'FUT-2']);
    });
  });

  describe('searchEvents', () => {
    beforeEach(async () => {
      await service.createEvent({
        eventCode: 'C-1',
        name: 'Rock Festival',
        venue: 'Madison Square',
        category: 'concert',
        dateTime: new Date('2026-12-18T19:00:00Z'),
        ticketPrice: 80,
        seatsAvailable: 200
      });
      await service.createEvent({
        eventCode: 'T-1',
        name: 'Hamlet',
        venue: 'Globe Theatre',
        category: 'theatre',
        dateTime: new Date('2026-12-22T19:00:00Z'),
        ticketPrice: 35,
        seatsAvailable: 50
      });
    });

    it('filters events by name, venue, category, date range, and price range', async () => {
      expect((await service.searchEvents({ name: 'rock' })).map((e) => e.eventCode)).toEqual(['C-1']);
      expect((await service.searchEvents({ venue: 'globe' })).map((e) => e.eventCode)).toEqual(['T-1']);
      expect((await service.searchEvents({ category: 'theatre' })).map((e) => e.eventCode)).toEqual(['T-1']);
      expect(
        (await service.searchEvents({ minPrice: 50, maxPrice: 100 })).map((e) => e.eventCode)
      ).toEqual(['C-1']);
      expect(
        (
          await service.searchEvents({
            startDate: new Date('2026-12-20T00:00:00Z'),
            endDate: new Date('2026-12-23T00:00:00Z')
          })
        ).map((e) => e.eventCode)
      ).toEqual(['T-1']);
    });

    it('rejects inverted price or date ranges with ValidationError', async () => {
      await expect(service.searchEvents({ minPrice: 100, maxPrice: 50 })).rejects.toThrow(ValidationError);
      await expect(
        service.searchEvents({
          startDate: new Date('2026-12-25T00:00:00Z'),
          endDate: new Date('2026-12-20T00:00:00Z')
        })
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('updateEvent', () => {
    it('allows updating an event while keeping its own eventCode', async () => {
      const created = await service.createEvent({
        eventCode: 'EVT-1',
        name: 'Original',
        venue: 'Venue 1',
        category: 'concert',
        dateTime: new Date('2026-12-20T18:00:00Z'),
        ticketPrice: 40,
        seatsAvailable: 50
      });

      const updated = await service.updateEvent(created.id, {
        eventCode: 'EVT-1',
        name: 'Updated Name'
      });

      expect(updated.name).toBe('Updated Name');
      expect(updated.eventCode).toBe('EVT-1');
    });

    it('rejects updating eventCode to a code owned by another event', async () => {
      const first = await service.createEvent({
        eventCode: 'EVT-1',
        name: 'First',
        venue: 'Venue 1',
        category: 'concert',
        dateTime: new Date('2026-12-20T18:00:00Z'),
        ticketPrice: 40,
        seatsAvailable: 50
      });
      const second = await service.createEvent({
        eventCode: 'EVT-2',
        name: 'Second',
        venue: 'Venue 2',
        category: 'sports',
        dateTime: new Date('2026-12-21T18:00:00Z'),
        ticketPrice: 60,
        seatsAvailable: 80
      });

      await expect(service.updateEvent(second.id, { eventCode: first.eventCode })).rejects.toThrow(
        ConflictError
      );
    });

    it('throws NotFoundError when updating a non-existent event', async () => {
      await expect(service.updateEvent('missing-id', { name: 'Nope' })).rejects.toThrow(NotFoundError);
    });
  });

  describe('deleteEvent & addSeats', () => {
    it('deletes an event with no confirmed bookings and throws NotFoundError when missing', async () => {
      const created = await service.createEvent({
        eventCode: 'DEL-1',
        name: 'Deletable',
        venue: 'Hall',
        category: 'theatre',
        dateTime: new Date('2026-12-20T18:00:00Z'),
        ticketPrice: 25,
        seatsAvailable: 30
      });

      await service.deleteEvent(created.id);
      await expect(service.deleteEvent(created.id)).rejects.toThrow(NotFoundError);
    });

    it('rejects deleting an event that has confirmed bookings with ConflictError', async () => {
      const created = await service.createEvent({
        eventCode: 'DEL-2',
        name: 'Booked Show',
        venue: 'Hall',
        category: 'theatre',
        dateTime: new Date('2026-12-20T18:00:00Z'),
        ticketPrice: 25,
        seatsAvailable: 30
      });
      repo.confirmedEventIds.add(created.id);

      await expect(service.deleteEvent(created.id)).rejects.toThrow(ConflictError);
    });

    it('adds positive whole-number seats and rejects non-positive or fractional seats', async () => {
      const created = await service.createEvent({
        eventCode: 'SEAT-1',
        name: 'Expandable',
        venue: 'Arena',
        category: 'sports',
        dateTime: new Date('2026-12-20T18:00:00Z'),
        ticketPrice: 30,
        seatsAvailable: 20
      });

      const updated = await service.addSeats(created.id, 50);
      expect(updated.seatsAvailable).toBe(70);

      await expect(service.addSeats(created.id, 0)).rejects.toThrow(ValidationError);
      await expect(service.addSeats(created.id, -5)).rejects.toThrow(ValidationError);
      await expect(service.addSeats(created.id, 2.5)).rejects.toThrow(ValidationError);
    });
  });
});
