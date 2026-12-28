import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Edit3,
  Trash2,
  Users,
  Eye,
  EyeOff,
  Loader2,
  CalendarX2,
} from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';

export function HostEventsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = async () => {
    if (!user?.id) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('events_with_stats')
      .select('*')
      .eq('host_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      toast.error(error.message || 'Could not load your events.');
    } else {
      setEvents(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const togglePublish = async (ev) => {
    setTogglingId(ev.id);
    const nextStatus = ev.status === 'published' ? 'draft' : 'published';
    const { error } = await supabase
      .from('events')
      .update({ status: nextStatus })
      .eq('id', ev.id);

    setTogglingId(null);
    if (error) {
      toast.error(error.message || 'Could not update event status.');
    } else {
      toast.success(nextStatus === 'published' ? 'Event published!' : 'Event moved to draft.');
      loadEvents();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const { error } = await supabase.from('events').delete().eq('id', deleteTarget.id);
    setDeleting(false);

    if (error) {
      toast.error(error.message || 'Could not delete event.');
    } else {
      toast.success(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      loadEvents();
    }
  };

  return (
    <AppShell pageTitle="My Events">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-text-primary">My Events</h1>
            <p className="text-sm text-text-secondary">
              Create, edit, publish/unpublish, delete, and manage attendees for your events.
            </p>
          </div>
          <Link to="/host/events/new" className="btn-primary self-start sm:self-auto">
            <PlusCircle className="h-4 w-4" />
            Create Event
          </Link>
        </div>

        {loading ? (
          <div className="card p-10 text-center text-sm text-text-secondary">
            <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto mb-2" />
            Loading your events...
          </div>
        ) : events.length === 0 ? (
          <div className="card p-12 text-center space-y-3">
            <CalendarX2 className="h-10 w-10 text-text-muted mx-auto" />
            <h2 className="font-display font-bold text-base text-text-primary">No events yet</h2>
            <p className="text-sm text-text-secondary max-w-sm mx-auto">
              Publish your first campus event so students can discover it and reserve seats online.
            </p>
            <Link to="/host/events/new" className="btn-primary inline-flex">
              <PlusCircle className="h-4 w-4" />
              Create Event
            </Link>
          </div>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[720px]">
              <thead className="bg-surface-dim border-b border-border text-xs font-semibold text-text-secondary uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-surface-dim/70 transition">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-text-primary">{ev.title}</div>
                      <div className="text-xs text-text-muted">
                        {ev.category} · {ev.venue}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary whitespace-nowrap">
                      {ev.event_date}
                      <div className="text-text-muted">{ev.event_time?.slice(0, 5)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                          ev.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {ev.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-text-primary whitespace-nowrap">
                      {ev.confirmed_count || 0} / {ev.total_seats}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/host/events/${ev.id}/registrations`}
                          className="btn-secondary py-1.5 px-2.5 text-xs"
                          title="Registrations & Check-in"
                        >
                          <Users className="h-3.5 w-3.5" />
                          Roster
                        </Link>
                        <button
                          type="button"
                          disabled={togglingId === ev.id}
                          onClick={() => togglePublish(ev)}
                          className="btn-secondary py-1.5 px-2.5 text-xs"
                          title={ev.status === 'published' ? 'Unpublish' : 'Publish'}
                        >
                          {ev.status === 'published' ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Unpublish
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              Publish
                            </>
                          )}
                        </button>
                        <Link
                          to={`/host/events/${ev.id}/edit`}
                          className="btn-secondary py-1.5 px-2.5 text-xs"
                          title="Edit Event"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          className="btn-secondary py-1.5 px-2.5 text-xs text-red-600 hover:bg-red-50 hover:border-red-200"
                          title="Delete Event"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-sm w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-text-primary">Delete event?</h3>
            <p className="text-sm text-text-secondary">
              This will permanently delete <strong>{deleteTarget.title}</strong> and all of its
              registrations and announcements.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Delete Event
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
