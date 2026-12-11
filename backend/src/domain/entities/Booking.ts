export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

/** Core Booking domain entity. */
export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
}
