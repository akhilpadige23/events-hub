import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Users, Calendar, Clock, Trash2, Loader2 } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../contexts/ToastContext';

export function AdminDashboardPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [uRes, eRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('events_with_stats').select('*').order('created_at', { ascending: false }),
    ]);
    if (uRes.data) setUsers(uRes.data);
    if (eRes.data) setEvents(eRes.data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const pendingHosts = users.filter((u) => u.role === 'host_pending');

  const removeEvent = async (ev) => {
    if (!window.confirm(`Remove event "${ev.title}"?`)) return;
    const { error } = await supabase.from('events').delete().eq('id', ev.id);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Event removed.');
      load();
    }
  };

  return (
    <AppShell pageTitle="Admin Overview">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-text-primary flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-primary" />
              Admin Portal
            </h1>
            <p className="text-sm text-text-secondary">
              Approve host requests, moderate events, and view registered accounts.
            </p>
          </div>
          <Link to="/admin/hosts" className="btn-primary self-start sm:self-auto">
            Review Host Requests ({pendingHosts.length})
          </Link>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="card p-5 flex items-center gap-4">
            <Clock className="h-6 w-6 text-amber-500" />
            <div>
              <p className="text-xs text-text-secondary">Pending Hosts</p>
              <p className="text-2xl font-bold">{loading ? '—' : pendingHosts.length}</p>
            </div>
          </div>
          <div className="card p-5 flex items-center gap-4">
            <Calendar className="h-6 w-6 text-primary" />
            <div>
              <p className="text-xs text-text-secondary">Total Events</p>
              <p className="text-2xl font-bold">{loading ? '—' : events.length}</p>
            </div>
          </div>
          <div className="card p-5 flex items-center gap-4">
            <Users className="h-6 w-6 text-emerald-600" />
            <div>
              <p className="text-xs text-text-secondary">Total Users</p>
              <p className="text-2xl font-bold">{loading ? '—' : users.length}</p>
            </div>
          </div>
        </div>

        {/* All Events Moderation */}
        <div className="card overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-border font-display font-bold text-sm">
            All Events ({events.length})
          </div>
          {loading ? (
            <div className="p-8 text-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary mx-auto" />
            </div>
          ) : events.length === 0 ? (
            <div className="p-8 text-center text-sm text-text-muted">No events created yet.</div>
          ) : (
            <table className="w-full text-sm text-left min-w-[600px]">
              <thead className="bg-surface-dim border-b border-border text-xs text-text-secondary uppercase">
                <tr>
                  <th className="px-4 py-2.5">Title</th>
                  <th className="px-4 py-2.5">Host</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-4 py-2.5 font-medium">{ev.title}</td>
                    <td className="px-4 py-2.5 text-xs text-text-secondary">
                      {ev.organization_display_name || '—'}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-text-secondary">{ev.event_date}</td>
                    <td className="px-4 py-2.5 text-xs">{ev.status}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => removeEvent(ev)}
                        className="btn-secondary py-1 px-2.5 text-xs text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* All Users */}
        <div className="card overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-border font-display font-bold text-sm">
            All Users ({users.length})
          </div>
          <table className="w-full text-sm text-left min-w-[600px]">
            <thead className="bg-surface-dim border-b border-border text-xs text-text-secondary uppercase">
              <tr>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Org / Dept</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-2.5 font-medium">{u.full_name}</td>
                  <td className="px-4 py-2.5 text-xs text-text-secondary">{u.email}</td>
                  <td className="px-4 py-2.5 text-xs font-semibold">{u.role}</td>
                  <td className="px-4 py-2.5 text-xs text-text-secondary">
                    {u.organization_name || u.department || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
