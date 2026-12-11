import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../components/EventCard';
import { EventItem } from '../types/api';

const baseEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CON-101',
  name: 'Jazz Under Stars',
  venue: 'City Amphitheatre',
  category: 'concert',
  dateTime: '2026-12-25T19:00:00Z',
  ticketPrice: 50,
  seatsAvailable: 12,
  createdAt: '2026-12-12T00:00:00Z',
  updatedAt: '2026-12-12T00:00:00Z'
};

describe('EventCard', () => {
  const now = new Date('2026-12-12T10:00:00Z');

  it('allows choosing ticket quantity and triggers onBook with selected count', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn().mockResolvedValue(undefined);

    render(<EventCard event={baseEvent} onBook={onBook} now={now} />);

    const input = screen.getByLabelText(/number of tickets for jazz under stars/i);
    await user.clear(input);
    await user.type(input, '3');

    const bookBtn = screen.getByRole('button', { name: /book/i });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);

    expect(onBook).toHaveBeenCalledWith('evt-1', 3);
  });

  it('disables the Book button when the event is sold out', () => {
    const soldOutEvent: EventItem = { ...baseEvent, seatsAvailable: 0 };
    render(<EventCard event={soldOutEvent} onBook={vi.fn()} now={now} />);

    const bookBtn = screen.getByRole('button', { name: /sold out/i });
    expect(bookBtn).toBeDisabled();
  });

  it('disables the Book button when the event has already started', () => {
    const startedEvent: EventItem = {
      ...baseEvent,
      dateTime: '2026-12-12T09:00:00Z'
    };
    render(<EventCard event={startedEvent} onBook={vi.fn()} now={now} />);

    const bookBtn = screen.getByRole('button', { name: /started/i });
    expect(bookBtn).toBeDisabled();
  });
});
