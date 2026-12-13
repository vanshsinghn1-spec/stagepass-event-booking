import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { eventsApi } from '../api/client';
import { AdminEventModal } from '../components/AdminEventModal';
import { useAuth } from '../context/AuthContext';
import { EventFormPayload, EventItem } from '../types/api';
import { formatCurrency, formatDateTime } from '../utils/format';

export function AdminPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadEvents = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    try {
      const data = await eventsApi.search(token, {});
      setEvents(data);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load events'
      });
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSaveEvent = async (payload: EventFormPayload) => {
    if (!token) return;
    if (editingEvent) {
      await eventsApi.update(token, editingEvent.id, payload);
      setFeedback({ type: 'success', text: `Updated "${payload.name}".` });
    } else {
      await eventsApi.create(token, payload);
      setFeedback({ type: 'success', text: `Created "${payload.name}".` });
    }
    await loadEvents();
  };

  const handleDelete = async (event: EventItem) => {
    if (!token) return;
    setFeedback(null);
    try {
      await eventsApi.remove(token, event.id);
      setFeedback({ type: 'success', text: `Deleted "${event.name}".` });
      await loadEvents();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not delete event'
      });
    }
  };

  const handleAddSeats = async (eventId: string) => {
    if (!token) return;
    setFeedback(null);
    const amount = Number(seatInputs[eventId] ?? '10');
    try {
      const updated = await eventsApi.addSeats(token, eventId, amount);
      setFeedback({
        type: 'success',
        text: `Added ${amount} seat(s) to "${updated.name}". Now ${updated.seatsAvailable} available.`
      });
      await loadEvents();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not add seats'
      });
    }
  };

  return (
    <div>
      <section className="bg-[#3B0A1E] py-10 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-rose-200/80">
              Organizer Console
            </p>
            <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight">Admin Studio</h1>
            <p className="mt-1 text-sm text-rose-100/80">
              Create events, adjust details or seat capacity, and remove unused events.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-md bg-[#D1384B] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-[#BC2F41]"
          >
            <Plus className="h-4 w-4" />
            Add Event
          </button>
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
          <div className="h-48 animate-pulse rounded-xl border border-[#E6DADC] bg-[#F7F5F3]" />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#E6DADC] bg-white shadow-xs">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[#E6DADC] bg-[#F7F5F3] text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                <tr>
                  <th className="px-4 py-3.5">Code</th>
                  <th className="px-4 py-3.5">Event &amp; Venue</th>
                  <th className="px-4 py-3.5">Date &amp; Time</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Seats</th>
                  <th className="px-4 py-3.5">Add Seats</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECEB]">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-[#FAF8F7]">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#52525B]">
                      {event.eventCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-[#141414]">{event.name}</p>
                      <p className="text-xs text-[#71717A]">
                        {event.venue} · <span className="capitalize">{event.category}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-[#52525B]">{formatDateTime(event.dateTime)}</td>
                    <td className="px-4 py-3.5 font-bold text-[#141414]">
                      {formatCurrency(event.ticketPrice)}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-[#0D6E52]">
                      {event.seatsAvailable}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          aria-label={`Seats to add for ${event.name}`}
                          value={seatInputs[event.id] ?? '10'}
                          onChange={(e) =>
                            setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                          }
                          className="w-16 rounded border border-[#D4CED0] bg-white px-2 py-1 text-center text-xs font-semibold text-[#141414]"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddSeats(event.id)}
                          className="inline-flex items-center gap-1 rounded bg-[#0D6E52] px-2.5 py-1 text-xs font-bold text-white transition hover:bg-[#0A5942]"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Add
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingEvent(event);
                            setModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[#D4CED0] bg-white px-2.5 py-1 text-xs font-semibold text-[#141414] hover:border-[#3B0A1E]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(event)}
                          className="inline-flex items-center gap-1 rounded border border-[#D1384B]/40 bg-[#FCEBEE] px-2.5 py-1 text-xs font-semibold text-[#B5293A] hover:bg-[#D1384B] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AdminEventModal
        isOpen={modalOpen}
        editingEvent={editingEvent}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveEvent}
      />
    </div>
  );
}
