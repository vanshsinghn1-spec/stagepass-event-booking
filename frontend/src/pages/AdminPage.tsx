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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Admin Studio</h1>
          <p className="mt-1 text-sm text-slate-400">
            Create events, adjust details or seat capacity, and remove unused events.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:from-indigo-400 hover:to-violet-500"
        >
          <Plus className="h-4 w-4" />
          Add Event
        </button>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {isLoading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/75">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event & Venue</th>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3">Add Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-mono text-xs text-slate-300">{event.eventCode}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">{event.name}</p>
                    <p className="text-xs text-slate-400">
                      {event.venue} · <span className="capitalize">{event.category}</span>
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{formatDateTime(event.dateTime)}</td>
                  <td className="px-4 py-3 font-medium text-white">
                    {formatCurrency(event.ticketPrice)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-emerald-300">
                    {event.seatsAvailable}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={1}
                        aria-label={`Seats to add for ${event.name}`}
                        value={seatInputs[event.id] ?? '10'}
                        onChange={(e) =>
                          setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                        }
                        className="w-16 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-center text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSeats(event.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-slate-700"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(event);
                          setModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(event)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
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

      <AdminEventModal
        isOpen={modalOpen}
        editingEvent={editingEvent}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveEvent}
      />
    </div>
  );
}
