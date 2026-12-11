import { Event } from '../entities/Event';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

/** Persistence port for Event operations. */
export interface IEventRepository {
  findById(id: string): Promise<Event | null>;
  findByEventCode(eventCode: string): Promise<Event | null>;
  findUpcoming(now: Date): Promise<Event[]>;
  search(filters: EventSearchFilters): Promise<Event[]>;
  create(input: CreateEventInput): Promise<Event>;
  update(id: string, input: UpdateEventInput): Promise<Event>;
  deleteIfNoConfirmedBookings(id: string): Promise<'DELETED' | 'NOT_FOUND' | 'HAS_CONFIRMED_BOOKINGS'>;
  addSeats(id: string, seats: number): Promise<Event | null>;
}
