import { useState } from 'react';
import { CalendarDays, MapPin, Music, Mic2, Trophy, Theater, Ticket } from 'lucide-react';
import { EventItem } from '../types/api';
import { formatCurrency, formatDateTime } from '../utils/format';

interface EventCardProps {
  event: EventItem;
  onBook: (eventId: string, tickets: number) => Promise<void>;
  now?: Date;
}

const CATEGORY_META: Record<string, { barColor: string; pillBg: string; pillText: string }> = {
  concert: {
    barColor: 'bg-[#0D6E52]',
    pillBg: 'bg-[#E5F3EE]',
    pillText: 'text-[#0D6E52]'
  },
  conference: {
    barColor: 'bg-[#3B0A1E]',
    pillBg: 'bg-[#F5E8EC]',
    pillText: 'text-[#3B0A1E]'
  },
  sports: {
    barColor: 'bg-[#D1384B]',
    pillBg: 'bg-[#FCEBEE]',
    pillText: 'text-[#B5293A]'
  },
  theatre: {
    barColor: 'bg-[#148F6B]',
    pillBg: 'bg-[#E6F4EF]',
    pillText: 'text-[#0D6E52]'
  }
};

function CategoryIcon({ category }: { category: string }) {
  const key = category.toLowerCase();
  const cls = 'h-4 w-4 text-white';
  if (key === 'concert') return <Music className={cls} />;
  if (key === 'conference') return <Mic2 className={cls} />;
  if (key === 'sports') return <Trophy className={cls} />;
  if (key === 'theatre') return <Theater className={cls} />;
  return <Ticket className={cls} />;
}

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

  const meta = CATEGORY_META[event.category.toLowerCase()] ?? {
    barColor: 'bg-[#D1384B]',
    pillBg: 'bg-[#FCEBEE]',
    pillText: 'text-[#B5293A]'
  };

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
    <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#E6DADC] bg-[#F7F5F3] transition hover:border-[#D1384B]/50 hover:bg-white hover:shadow-md">
      {/* Top ticket-card accent strip */}
      <div className={`h-2 w-full ${meta.barColor}`} />

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D1384B] shadow-xs">
                <CategoryIcon category={event.category} />
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${meta.pillBg} ${meta.pillText}`}
              >
                {event.category}
              </span>
            </div>
            <span className="rounded border border-[#E2DCDE] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#52525B]">
              {event.eventCode}
            </span>
          </div>

          <h3 className="text-lg font-bold tracking-tight text-[#141414]">{event.name}</h3>

          <div className="mt-3 space-y-2 text-[13px] text-[#52525B]">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-[#8C7A80]" />
              <span>{event.venue}</span>
            </div>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0 text-[#8C7A80]" />
              <span>{formatDateTime(event.dateTime)}</span>
            </div>
          </div>

          <div className="mt-4 flex items-baseline justify-between border-t border-[#E8E2E4] pt-3">
            <div>
              {hasStarted ? (
                <span className="text-xs font-bold uppercase tracking-wide text-[#D1384B]">
                  Event Started
                </span>
              ) : isSoldOut ? (
                <span className="text-xs font-bold uppercase tracking-wide text-[#D1384B]">
                  Sold Out
                </span>
              ) : (
                <span className="text-xs font-bold text-[#0D6E52]">
                  {event.seatsAvailable} seats left
                </span>
              )}
            </div>
            <div className="text-right">
              <span className="text-lg font-extrabold text-[#141414]">
                {formatCurrency(event.ticketPrice)}
              </span>
              <span className="text-[11px] text-[#71717A]"> / ticket</span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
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
            className="w-16 rounded-md border border-[#D4CED0] bg-white px-2.5 py-2 text-center text-sm font-semibold text-[#141414] focus:border-[#3B0A1E] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#EFECEB] disabled:text-[#A1A1AA]"
          />
          <button
            type="button"
            disabled={isDisabled}
            onClick={handleBookClick}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#D1384B] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#BC2F41] disabled:cursor-not-allowed disabled:bg-[#E4E0DF] disabled:text-[#78716C]"
          >
            <Ticket className="h-3.5 w-3.5" />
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
