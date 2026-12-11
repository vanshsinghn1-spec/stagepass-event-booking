import { z } from 'zod';

const isoDateSchema = z.coerce.date({ invalid_type_error: 'Invalid date/time format' });

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(50),
  name: z.string().trim().min(2, 'Event name must be at least 2 characters').max(150),
  venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(150),
  category: z.string().trim().min(2, 'Category is required').max(50),
  dateTime: isoDateSchema,
  ticketPrice: z.coerce.number().finite().min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z.coerce.number().int('Seats available must be a whole number').min(0)
});

export const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided for update'
);

export const addSeatsSchema = z.object({
  seats: z.number().int('Seats must be a whole number').min(1, 'Seats must be at least 1')
});

export const searchEventsQuerySchema = z.object({
  name: z.string().trim().optional(),
  venue: z.string().trim().optional(),
  category: z.string().trim().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional()
});
