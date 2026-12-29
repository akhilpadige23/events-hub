import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, CalendarDays, Compass, ArrowRight } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { computeStudentPassStats, getLocalDateString } from '../../lib/events';
import { EventCard } from '../../components/EventCard';

export function StudentDashboardPage() {
  const { profile, user } = useAuth();
  const [stats, setStats] = useState({ confirmed: 0, upcoming30: 0, openEvents: 0 });
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadDashboard = useCallback(
    async (isActive = () => true) => {
      if (!user?.id) return;
      setLoading(true);
      setLoadError('');
      const today = getLocalDateString(0);

      const [eventsRes, regsRes] = await Promise.all([
        supabase
          .from('events_with_stats')
          .select('*')
          .eq('status', 'published')
          .gte('event_date', today)
          .order('event_date', { ascending: true }),
        supabase
          .from('registrations')
          .select('id, status, event_id, events(event_date)')
          .eq('student_id', user.id)
          .eq('status', 'confirmed'),
      ]);

      if (!isActive()) return;

      if (eventsRes.error || regsRes.error) {
        setLoadError('Could not load the latest pass counts. Please refresh.');
      }

      const allOpen = eventsRes.data || [];
      const confirmedRegs = regsRes.data || [];

      setStats(computeStudentPassStats(confirmedRegs, allOpen.length));
      setUpcomingEvents(allOpen.slice(0, 3));
      setLoading(false);
    },
    [user?.id]
  );

  useEffect(() => {
    let active = true;
    loadDashboard(() => active);

    const handleFocus = () => loadDashboard(() => active);
    window.addEventListener('focus', handleFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadDashboard]);

  return (
    <AppShell pageTitle="Student Dashboard">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-text-primary">
              Welcome back, {profile?.full_name?.split(' ')[0] || 'Student'}!
            </h1>
            <p className="text-sm text-text-secondary">
              {profile?.student_id ? `${profile.student_id} · ` : ''}
              {profile?.department || 'Student'}
              {profile?.year ? ` · ${profile.year}` : ''}
            </p>
          </div>
          <Link to="/events" className="btn-primary self-start sm:self-auto">
            Browse All Events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
            {loadError}
          </div>
        )}

        {/* Stat cards */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="card p-5 flex items-center gap-4">
            <div className="h-11 w-11 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary">Confirmed Passes</p>
              <p className="text-2xl font-bold text-text-primary">{loading ? '—' : stats.confirmed}</p>
            </div>
          </div>

          <div className="card p-5 flex items-center gap-4">
            <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary">Upcoming in 30 Days</p>
              <p className="text-2xl font-bold text-text-primary">{loading ? '—' : stats.upcoming30}</p>
            </div>
          </div>

          <div className="card p-5 flex items-center gap-4">
            <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-text-secondary">Open Events to Join</p>
              <p className="text-2xl font-bold text-text-primary">{loading ? '—' : stats.openEvents}</p>
            </div>
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-text-primary">Upcoming Events</h2>
            <Link to="/events" className="text-xs font-semibold text-primary hover:underline">
              See all →
            </Link>
          </div>
          {upcomingEvents.length === 0 ? (
            <div className="card p-8 text-center text-sm text-text-secondary">
              No upcoming events right now.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {upcomingEvents.map((ev) => (
                <EventCard key={ev.id} event={ev} />
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
