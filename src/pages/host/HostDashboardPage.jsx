import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  ListChecks,
  Users,
  PlusCircle,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

export function HostDashboardPage() {
  const { user, profile } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!user?.id) return;
      const { data, error } = await supabase
        .from('events_with_stats')
        .select('*')
        .eq('host_id', user.id)
        .order('event_date', { ascending: true });

      if (!error && data) setEvents(data);
      setLoading(false);
    }
    load();
  }, [user?.id]);

  const today = new Date().toISOString().split('T')[0];
  const totalEvents = events.length;
  const upcomingEvents = events.filter((e) => e.event_date >= today).length;
  const totalRegs = events.reduce((acc, e) => acc + (e.confirmed_count || 0), 0);
  const totalSeats = events.reduce((acc, e) => acc + (e.total_seats || 0), 0);
  const totalCheckedIn = events.reduce((acc, e) => acc + (e.checked_in_count || 0), 0);
  const seatsFilledPct = totalSeats > 0 ? Math.round((totalRegs / totalSeats) * 100) : 0;
  const attendancePct = totalRegs > 0 ? Math.round((totalCheckedIn / totalRegs) * 100) : 0;

  return (
    <AppShell pageTitle="Host Dashboard">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5 mb-2">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approved Host
            </div>
            <h1 className="font-display text-2xl font-bold text-text-primary">
              {profile?.organization_name || profile?.club_name || profile?.full_name}
            </h1>
            <p className="text-sm text-text-secondary">
              {profile?.host_type || 'Organizer'} · Manage your events, seat limits, and attendance.
            </p>
          </div>
          <Link to="/host/events/new" className="btn-primary self-start sm:self-auto">
            <PlusCircle className="h-4 w-4" />
            Create Event
          </Link>
        </div>

        {/* 4 Analytics Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
              <span>Total Events</span>
              <ListChecks className="h-4 w-4 text-primary" />
            </div>
            <p className="text-2xl font-bold text-text-primary">{loading ? '—' : totalEvents}</p>
            <p className="text-[11px] text-text-muted">Drafts &amp; published</p>
          </div>

          <div className="card p-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
              <span>Upcoming Events</span>
              <CalendarDays className="h-4 w-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-text-primary">{loading ? '—' : upcomingEvents}</p>
            <p className="text-[11px] text-text-muted">Scheduled today or later</p>
          </div>

          <div className="card p-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
              <span>Total Registrations</span>
              <Users className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-text-primary">{loading ? '—' : totalRegs}</p>
            <p className="text-[11px] text-text-muted">Confirmed student passes</p>
          </div>

          <div className="card p-5 space-y-1">
            <div className="flex items-center justify-between text-xs font-medium text-text-secondary">
              <span>Seats Filled</span>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            <p className="text-2xl font-bold text-text-primary">
              {loading ? '—' : `${seatsFilledPct}%`}
            </p>
            <p className="text-[11px] text-text-muted">
              {totalRegs} / {totalSeats} seats · Attendance {attendancePct}%
            </p>
          </div>
        </div>

        {/* Recent Events */}
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-text-primary">Your Events</h2>
            <Link
              to="/host/events"
              className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
            >
              Manage all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-text-secondary">
              <Loader2 className="h-5 w-5 animate-spin text-primary mx-auto mb-2" />
              Loading events...
            </div>
          ) : events.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-text-secondary">
                You haven&apos;t created any events yet.
              </p>
              <Link to="/host/events/new" className="btn-primary inline-flex">
                <PlusCircle className="h-4 w-4" />
                Create Your First Event
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border-subtle">
              {events.slice(0, 5).map((ev) => (
                <div
                  key={ev.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-surface-dim transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-text-primary truncate">
                        {ev.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          ev.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {ev.status}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">
                      {ev.category} · {ev.event_date} · {ev.venue}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-medium text-text-secondary">
                      {ev.confirmed_count || 0} / {ev.total_seats} seats
                    </span>
                    <Link
                      to={`/host/events/${ev.id}/registrations`}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      Registrations
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
