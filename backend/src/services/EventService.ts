import { Event } from '../domain/entities/Event';
import { ConflictError, NotFoundError, ValidationError } from '../domain/errors/DomainError';
import { IClock } from '../domain/ports/IClock';
import {
  CreateEventInput,
  EventSearchFilters,
  IEventRepository,
  UpdateEventInput
} from '../domain/ports/IEventRepository';

/**
 * Coordinates event lifecycle, uniqueness rules, search validation, and seat capacity updates.
 */
export class EventService {
  constructor(
    private readonly eventRepository: IEventRepository,
    private readonly clock: IClock
  ) {}

  /** Creates a new event after verifying event code uniqueness and numeric bounds. */
  async createEvent(input: CreateEventInput): Promise<Event> {
    const normalizedCode = this.normalizeEventCode(input.eventCode);
    this.validateNumericFields(input.ticketPrice, input.seatsAvailable);

    const existing = await this.eventRepository.findByEventCode(normalizedCode);
    if (existing) {
      throw new ConflictError(`Event code "${normalizedCode}" is already in use`);
    }

    return this.eventRepository.create({
      ...input,
      eventCode: normalizedCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category.trim().toLowerCase(),
      ticketPrice: this.roundPrice(input.ticketPrice)
    });
  }

  /** Lists all upcoming events strictly after the current clock timestamp. */
  async listUpcomingEvents(): Promise<Event[]> {
    return this.eventRepository.findUpcoming(this.clock.now());
  }

  /** Searches events across optional name, venue, category, date range, and price range filters. */
  async searchEvents(filters: EventSearchFilters): Promise<Event[]> {
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      throw new ValidationError('startDate cannot be after endDate');
    }
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new ValidationError('minPrice cannot exceed maxPrice');
    }

    return this.eventRepository.search({
      ...filters,
      name: filters.name?.trim() || undefined,
      venue: filters.venue?.trim() || undefined,
      category: filters.category?.trim().toLowerCase() || undefined
    });
  }

  /** Updates an existing event while enforcing event code uniqueness across other events. */
  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (input.ticketPrice !== undefined) {
      this.validateTicketPrice(input.ticketPrice);
    }
    if (input.seatsAvailable !== undefined) {
      this.validateSeats(input.seatsAvailable);
    }

    let normalizedCode: string | undefined;
    if (input.eventCode !== undefined) {
      normalizedCode = this.normalizeEventCode(input.eventCode);
      const codeOwner = await this.eventRepository.findByEventCode(normalizedCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(`Event code "${normalizedCode}" is already in use`);
      }
    }

    return this.eventRepository.update(id, {
      ...input,
      eventCode: normalizedCode,
      name: input.name?.trim(),
      venue: input.venue?.trim(),
      category: input.category?.trim().toLowerCase(),
      ticketPrice: input.ticketPrice !== undefined ? this.roundPrice(input.ticketPrice) : undefined
    });
  }

  /** Deletes an event unless it has active confirmed bookings. */
  async deleteEvent(id: string): Promise<void> {
    const outcome = await this.eventRepository.deleteIfNoConfirmedBookings(id);
    if (outcome === 'NOT_FOUND') {
      throw new NotFoundError('Event not found');
    }
    if (outcome === 'HAS_CONFIRMED_BOOKINGS') {
      throw new ConflictError('Cannot delete an event with confirmed bookings');
    }
  }

  /** Adds a positive whole number of seats to an existing event. */
  async addSeats(id: string, seats: number): Promise<Event> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new ValidationError('Seats to add must be a whole number of at least 1');
    }

    const updated = await this.eventRepository.addSeats(id, seats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  private normalizeEventCode(code: string): string {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      throw new ValidationError('Event code is required');
    }
    return trimmed;
  }

  private validateNumericFields(ticketPrice: number, seatsAvailable: number): void {
    this.validateTicketPrice(ticketPrice);
    this.validateSeats(seatsAvailable);
  }

  private validateTicketPrice(ticketPrice: number): void {
    if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
      throw new ValidationError('Ticket price must be a non-negative number');
    }
  }

  private validateSeats(seatsAvailable: number): void {
    if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
      throw new ValidationError('Seats available must be a non-negative whole number');
    }
  }

  private roundPrice(price: number): number {
    return Math.round(price * 100) / 100;
  }
}
