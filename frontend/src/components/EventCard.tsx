import { useState } from 'react';
import { CalendarDays, MapPin, Ticket, Users } from 'lucide-react';
import { EventItem } from '../types/api';
import { formatCurrency, formatDateTime } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBook: (eventId: string, tickets: number) => Promise<void>;
  now?: Date;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-pink-500/15 text-pink-300 ring-pink-500/30',
  conference: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 ring-amber-500/30'
};

export function EventCard({ event, onBook, now = new Date() }: EventCardProps) {
  const [ticketInput, setTicketInput] = useState('1');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasStarted = new Date(event.dateTime).getTime() <= now.getTime();
  const isSoldOut = event.seatsAvailable <= 0;
  const isDisabled = hasStarted || isSoldOut || isSubmitting;

  const parsedTickets = Number.parseInt(ticketInput, 10);
  const effectiveTickets = Number.isNaN(parsedTickets)
    ? 1
    : Math.min(Math.max(1, parsedTickets), Math.max(1, event.seatsAvailable));

  const badgeStyle =
    CATEGORY_STYLES[event.category.toLowerCase()] ??
    'bg-indigo-500/15 text-indigo-300 ring-indigo-500/30';

  const handleBookClick = async () => {
    if (isDisabled) return;
    setIsSubmitting(true);
    try {
      await onBook(event.id, effectiveTickets);
      setTicketInput('1');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTicketChange = (raw: string) => {
    if (raw === '') {
      setTicketInput('');
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    const clamped =
      event.seatsAvailable > 0 ? Math.min(Math.max(1, parsed), event.seatsAvailable) : 1;
    setTicketInput(String(clamped));
  };

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg transition hover:border-indigo-500/40 hover:bg-slate-900">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${badgeStyle}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
            {event.eventCode}
          </span>
        </div>

        <h3 className="text-lg font-semibold text-white group-hover:text-indigo-300 transition-colors">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <Users className="h-4 w-4 text-slate-400" />
              {hasStarted ? (
                <span className="font-medium text-rose-400">Event Started</span>
              ) : isSoldOut ? (
                <span className="font-medium text-rose-400">Sold Out</span>
              ) : (
                <span
                  className={
                    event.seatsAvailable <= 10
                      ? 'font-medium text-amber-300'
                      : 'font-medium text-emerald-300'
                  }
                >
                  {event.seatsAvailable} seats left
                </span>
              )}
            </span>
            <span className="text-base font-bold text-white">
              {formatCurrency(event.ticketPrice)}
              <span className="text-xs font-normal text-slate-400"> / ticket</span>
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-800/80 pt-4">
        <div className="flex items-center gap-2.5">
          <label htmlFor={`tickets-${event.id}`} className="sr-only">
            Number of tickets for {event.name}
          </label>
          <input
            id={`tickets-${event.id}`}
            type="number"
            min={1}
            max={Math.max(1, event.seatsAvailable)}
            value={ticketInput}
            disabled={isDisabled}
            onChange={(e) => handleTicketChange(e.target.value)}
            onBlur={() => {
              if (!ticketInput) setTicketInput('1');
            }}
            className="w-20 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-center text-sm font-medium text-white focus:border-indigo-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />
          <button
            type="button"
            disabled={isDisabled}
            onClick={handleBookClick}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-400 hover:to-violet-500 disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-400 disabled:shadow-none"
          >
            <Ticket className="h-4 w-4" />
            {hasStarted
              ? 'Started'
              : isSoldOut
              ? 'Sold Out'
              : isSubmitting
              ? 'Booking...'
              : `Book (${formatCurrency(event.ticketPrice * effectiveTickets)})`}
          </button>
        </div>
      </div>
    </article>
  );
}
