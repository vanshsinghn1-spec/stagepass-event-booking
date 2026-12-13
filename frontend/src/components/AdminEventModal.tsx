import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { EventFormPayload, EventItem } from '../types/api';
import { toLocalDateTimeInputValue } from '../utils/format';

interface AdminEventModalProps {
  isOpen: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSubmit: (payload: EventFormPayload) => Promise<void>;
}

export function AdminEventModal({
  isOpen,
  editingEvent,
  onClose,
  onSubmit
}: AdminEventModalProps) {
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('concert');
  const [dateTime, setDateTime] = useState('');
  const [ticketPrice, setTicketPrice] = useState('50');
  const [seatsAvailable, setSeatsAvailable] = useState('100');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingEvent) {
      setEventCode(editingEvent.eventCode);
      setName(editingEvent.name);
      setVenue(editingEvent.venue);
      setCategory(editingEvent.category);
      setDateTime(toLocalDateTimeInputValue(editingEvent.dateTime));
      setTicketPrice(String(editingEvent.ticketPrice));
      setSeatsAvailable(String(editingEvent.seatsAvailable));
    } else {
      setEventCode('');
      setName('');
      setVenue('');
      setCategory('concert');
      const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      setDateTime(toLocalDateTimeInputValue(nextWeek.toISOString()));
      setTicketPrice('50');
      setSeatsAvailable('100');
    }
  }, [isOpen, editingEvent]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      await onSubmit({
        eventCode,
        name,
        venue,
        category,
        dateTime: new Date(dateTime).toISOString(),
        ticketPrice: Number(ticketPrice),
        seatsAvailable: Number(seatsAvailable)
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-md border border-[#D4CED0] bg-white px-3 py-2 text-sm text-[#141414] focus:border-[#3B0A1E] focus:outline-none';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-[#E6DADC] bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#3B0A1E] px-6 py-4 text-white">
          <h2 className="text-base font-bold tracking-tight">
            {editingEvent ? 'Update Event' : 'Create New Event'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-white/75 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-md border border-[#D1384B]/40 bg-[#FCEBEE] px-4 py-2.5 text-sm font-medium text-[#9F1F30]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="event-code" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  Event Code
                </label>
                <input
                  id="event-code"
                  required
                  value={eventCode}
                  onChange={(e) => setEventCode(e.target.value)}
                  placeholder="CON-2026-99"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="event-category" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  Category
                </label>
                <select
                  id="event-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                >
                  <option value="concert">Concert</option>
                  <option value="conference">Conference</option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="event-name" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                Event Name
              </label>
              <input
                id="event-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Summer Indie Fest"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="event-venue" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                Venue
              </label>
              <input
                id="event-venue"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Central Amphitheatre"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="event-datetime" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                Date &amp; Time
              </label>
              <input
                id="event-datetime"
                type="datetime-local"
                required
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="event-price" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  Ticket Price ($)
                </label>
                <input
                  id="event-price"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={ticketPrice}
                  onChange={(e) => setTicketPrice(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="event-seats" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  Seats Available
                </label>
                <input
                  id="event-seats"
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={seatsAvailable}
                  onChange={(e) => setSeatsAvailable(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-[#E8E2E4] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[#D4CED0] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#52525B] hover:bg-[#F7F5F3]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-md bg-[#D1384B] px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#BC2F41] disabled:opacity-60"
              >
                {isSaving ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
