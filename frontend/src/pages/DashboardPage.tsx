import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarX2, CheckCircle2 } from 'lucide-react';
import { eventsApi } from '../api/client';
import { EventCard } from '../components/EventCard';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { useAuth } from '../context/AuthContext';
import { EventItem, EventSearchFilters } from '../types/api';

const EMPTY_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: ''
};

export function DashboardPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [isFiltered, setIsFiltered] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadUpcoming = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const data = await eventsApi.listUpcoming(token);
      setEvents(data);
      setIsFiltered(false);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not load upcoming events'
      });
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUpcoming();
  }, [loadUpcoming]);

  const handleSearch = async () => {
    if (!token) return;
    setIsLoading(true);
    setBanner(null);
    try {
      const data = await eventsApi.search(token, filters);
      setEvents(data);
      setIsFiltered(true);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Search failed'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setBanner(null);
    loadUpcoming();
  };

  const handleBook = async (eventId: string, tickets: number) => {
    if (!token) return;
    setBanner(null);
    try {
      const booking = await eventsApi.book(token, eventId, tickets);
      setBanner({
        type: 'success',
        text: `Booked ${booking.tickets} ticket(s) successfully! Total: $${booking.totalPrice.toFixed(2)}.`
      });
      if (isFiltered) {
        const refreshed = await eventsApi.search(token, filters);
        setEvents(refreshed);
      } else {
        await loadUpcoming();
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Booking failed'
      });
    }
  };

  return (
    <div>
      {/* Burgundy Hero Band matching reference */}
      <section className="bg-[#3B0A1E] py-12 text-white sm:py-14">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-wide text-rose-200/80">
              StagePass.Events
            </p>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[42px]">
              Secure Tickets For Every Event!
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-rose-100/80">
              StagePass provides instant ticket reservations for festivals, concerts, conferences, sports, and theatre shows with live seat tracking.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/bookings"
                className="rounded-md bg-[#D1384B] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#BC2F41]"
              >
                View My Bookings
              </Link>
              <span className="rounded-md border border-white/20 px-4 py-2.5 text-xs font-semibold text-rose-100">
                {events.length} Upcoming Event{events.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>

          {/* Crisp layered ticket illustration matching reference */}
          <div className="hidden justify-end lg:col-span-5 lg:flex" aria-hidden="true">
            <div className="relative w-72 rounded-xl bg-white p-5 text-[#141414] shadow-2xl">
              <div className="-mx-5 -mt-5 mb-4 h-5 rounded-t-xl bg-[#0A0A0A]" />
              <div className="space-y-2.5">
                <div className="h-2 w-full rounded bg-[#E7E4E2]" />
                <div className="h-2 w-5/6 rounded bg-[#E7E4E2]" />
                <div className="h-2 w-4/6 rounded bg-[#E7E4E2]" />
                <div className="h-2 w-3/4 rounded bg-[#E7E4E2]" />
              </div>
              <div className="mt-5 h-20 rounded-lg bg-[#E4F3ED]" />
              <div className="absolute -bottom-3 -left-8 w-24 rounded-lg bg-[#5AB472] p-3 shadow-lg">
                <div className="space-y-1.5">
                  <div className="h-1.5 w-full rounded bg-white/75" />
                  <div className="h-1.5 w-5/6 rounded bg-white/75" />
                  <div className="h-1.5 w-4/5 rounded bg-white/75" />
                  <div className="h-1.5 w-2/3 rounded bg-white/75" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main White Content Canvas */}
      <section className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <div className="space-y-2 text-center">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#8C7A80]">
            Live Box Office
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#141414] sm:text-3xl">
            Upcoming Events
          </h2>
        </div>

        <SearchFilterBar
          filters={filters}
          onChange={setFilters}
          onSearch={handleSearch}
          onReset={handleReset}
        />

        {banner && (
          <div
            role={banner.type === 'error' ? 'alert' : 'status'}
            className={`flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm font-semibold ${
              banner.type === 'success'
                ? 'border-[#0D6E52]/30 bg-[#E5F3EE] text-[#0D6E52]'
                : 'border-[#D1384B]/30 bg-[#FCEBEE] text-[#9F1F30]'
            }`}
          >
            {banner.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{banner.text}</span>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-64 animate-pulse rounded-xl border border-[#E6DADC] bg-[#F7F5F3]"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D4CED0] bg-[#F7F5F3] px-6 py-14 text-center">
            <CalendarX2 className="h-10 w-10 text-[#8C7A80]" />
            <h3 className="mt-3 text-lg font-bold text-[#141414]">No events match your view</h3>
            <p className="mt-1 text-sm text-[#52525B]">
              Try clearing your search filters or check back soon for new events.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={handleBook} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
