import { useCallback, useEffect, useState } from 'react';
import { CalendarX2, CheckCircle2, Sparkles } from 'lucide-react';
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
    <div className="space-y-6">
      <section className="rounded-3xl border border-indigo-500/20 bg-gradient-to-r from-indigo-950/70 via-slate-900 to-violet-950/60 p-6 sm:p-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              Live Box Office
            </span>
            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Upcoming Events
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Browse concerts, conferences, sports, and theatre shows. Instant confirmation with real-time seat inventory.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-right">
            <p className="text-xs text-slate-400">Showing</p>
            <p className="text-xl font-bold text-white">{events.length} event(s)</p>
          </div>
        </div>
      </section>

      <SearchFilterBar
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      {banner && (
        <div
          role={banner.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${
            banner.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {banner.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{banner.text}</span>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-14 text-center">
          <CalendarX2 className="h-10 w-10 text-slate-500" />
          <h2 className="mt-3 text-lg font-semibold text-white">No events match your view</h2>
          <p className="mt-1 text-sm text-slate-400">
            Try clearing your search filters or check back soon for new events.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={handleBook} />
          ))}
        </div>
      )}
    </div>
  );
}
