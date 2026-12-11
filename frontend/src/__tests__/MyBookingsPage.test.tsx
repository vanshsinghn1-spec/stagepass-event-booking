import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MyBookingsPage } from '../pages/MyBookingsPage';
import { bookingsApi } from '../api/client';
import { BookingWithEvent } from '../types/api';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    token: 'fake-jwt',
    user: { id: 'u1', name: 'Alice', email: 'alice@test.com', role: 'USER' },
    isAuthenticated: true,
    isAdmin: false
  })
}));

vi.mock('../api/client', () => ({
  bookingsApi: {
    myBookings: vi.fn(),
    cancel: vi.fn()
  }
}));

describe('MyBookingsPage', () => {
  const now = new Date('2026-12-12T10:00:00Z');

  const sampleBookings: BookingWithEvent[] = [
    {
      id: 'b-upcoming',
      userId: 'u1',
      eventId: 'e1',
      tickets: 2,
      totalPrice: 100,
      status: 'CONFIRMED',
      bookedAt: '2026-12-12T08:00:00Z',
      event: {
        id: 'e1',
        eventCode: 'UP-1',
        name: 'Upcoming Concert',
        venue: 'Hall A',
        category: 'concert',
        dateTime: '2026-12-20T19:00:00Z',
        ticketPrice: 50,
        seatsAvailable: 18,
        createdAt: '2026-12-10T00:00:00Z',
        updatedAt: '2026-12-10T00:00:00Z'
      }
    },
    {
      id: 'b-cancelled',
      userId: 'u1',
      eventId: 'e2',
      tickets: 1,
      totalPrice: 40,
      status: 'CANCELLED',
      bookedAt: '2026-12-12T07:00:00Z',
      event: {
        id: 'e2',
        eventCode: 'CAN-1',
        name: 'Already Cancelled Show',
        venue: 'Hall B',
        category: 'theatre',
        dateTime: '2026-12-22T19:00:00Z',
        ticketPrice: 40,
        seatsAvailable: 10,
        createdAt: '2026-12-10T00:00:00Z',
        updatedAt: '2026-12-10T00:00:00Z'
      }
    },
    {
      id: 'b-started',
      userId: 'u1',
      eventId: 'e3',
      tickets: 1,
      totalPrice: 30,
      status: 'CONFIRMED',
      bookedAt: '2026-12-11T07:00:00Z',
      event: {
        id: 'e3',
        eventCode: 'PAST-1',
        name: 'Already Started Match',
        venue: 'Stadium',
        category: 'sports',
        dateTime: '2026-12-12T09:00:00Z',
        ticketPrice: 30,
        seatsAvailable: 5,
        createdAt: '2026-12-10T00:00:00Z',
        updatedAt: '2026-12-10T00:00:00Z'
      }
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(bookingsApi.myBookings).mockResolvedValue(sampleBookings);
    vi.mocked(bookingsApi.cancel).mockResolvedValue({
      ...sampleBookings[0],
      status: 'CANCELLED'
    });
  });

  it('shows Cancel button only for confirmed upcoming bookings and calls cancel API', async () => {
    const user = userEvent.setup();
    render(<MyBookingsPage now={now} />);

    await waitFor(() => {
      expect(screen.getByText('Upcoming Concert')).toBeInTheDocument();
    });

    expect(screen.getByText('Already Cancelled Show')).toBeInTheDocument();
    expect(screen.getByText('Already Started Match')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(bookingsApi.cancel).toHaveBeenCalledWith('fake-jwt', 'b-upcoming');
  });
});
