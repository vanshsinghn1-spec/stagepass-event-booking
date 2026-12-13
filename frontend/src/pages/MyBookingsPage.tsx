import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, MapPin, QrCode, Ticket, XCircle } from 'lucide-react';
import { bookingsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { BookingWithEvent } from '../types/api';
import { formatCurrency, formatDateTime } from '../utils/format';

export function MyBookingsPage({ now = new Date() }: { now?: Date }) {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingWithEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const data = await bookingsApi.myBookings(token);
      setBookings(data);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load bookings'
      });
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: string) => {
    if (!token) return;
    setFeedback(null);
    setCancellingId(bookingId);
    try {
      await bookingsApi.cancel(token, bookingId);
      setFeedback({
        type: 'success',
        text: 'Booking cancelled and tickets returned to event availability.'
      });
      await loadBookings();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not cancel booking'
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div>
      <section className="bg-[#3B0A1E] py-10 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-[11px] font-bold uppercase tracking-widest text-rose-200/80">
            Reservation Ledger
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight">My Bookings</h1>
          <p className="mt-1 text-sm text-rose-100/80">
            Review your ticket receipts and cancel eligible bookings before an event starts.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`rounded-lg border px-4 py-3 text-sm font-semibold ${
              feedback.type === 'success'
                ? 'border-[#0D6E52]/30 bg-[#E5F3EE] text-[#0D6E52]'
                : 'border-[#D1384B]/30 bg-[#FCEBEE] text-[#9F1F30]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-[#E6DADC] bg-[#F7F5F3]"
              />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D4CED0] bg-[#F7F5F3] px-6 py-14 text-center">
            <Ticket className="h-10 w-10 text-[#8C7A80]" />
            <h2 className="mt-3 text-lg font-bold text-[#141414]">No bookings yet</h2>
            <p className="mt-1 text-sm text-[#52525B]">
              Explore upcoming events and reserve your first tickets.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const eventStarted = new Date(booking.event.dateTime).getTime() <= now.getTime();
              const canCancel = booking.status === 'CONFIRMED' && !eventStarted;

              return (
                <article
                  key={booking.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#E6DADC] bg-[#F7F5F3] p-5 transition hover:bg-white sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#E6DADC] bg-white sm:flex">
                      <QrCode className="h-8 w-8 text-[#141414]" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded border border-[#D4CED0] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#52525B]">
                          {booking.event.eventCode}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            booking.status === 'CONFIRMED'
                              ? 'bg-[#E5F3EE] text-[#0D6E52]'
                              : 'bg-[#FCEBEE] text-[#B5293A]'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>

                      <h2 className="text-lg font-bold tracking-tight text-[#141414]">
                        {booking.event.name}
                      </h2>

                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-[#52525B]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-[#8C7A80]" />
                          {booking.event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-4 w-4 text-[#8C7A80]" />
                          Event: {formatDateTime(booking.event.dateTime)}
                        </span>
                      </div>
                      <p className="text-xs text-[#71717A]">
                        Booked on {formatDateTime(booking.bookedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-5 border-t border-[#E6DADC] pt-3 sm:border-t-0 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <p className="text-xs font-medium text-[#52525B]">
                        {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                      </p>
                      <p className="text-lg font-extrabold text-[#141414]">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                    </div>

                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancel(booking.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#D1384B] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#D1384B] transition hover:bg-[#D1384B] hover:text-white disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
