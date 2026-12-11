import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Number of tickets must be a whole number' })
    .int('Number of tickets must be a whole number')
    .min(1, 'Number of tickets must be at least 1')
});
