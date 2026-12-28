import { useEffect, useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, CalendarX2, ArrowLeft } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { PORTAL_CONFIG } from '../config/portal';
import { useAuth } from '../contexts/AuthContext';
import { AppShell } from '../components/AppShell';
import { BrandLogo } from '../components/BrandLogo';
import { EventCard } from '../components/EventCard';

export function EventsPage() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');

  useEffect(() => {
    async function loadEvents() {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const today = new Date().toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('events_with_stats')
        .select('*')
        .eq('status', 'published')
        .gte('event_date', today)
        .order('event_date', { ascending: true });

      if (!error && data) {
        setEvents(data);
      }
      setLoading(false);
    }

    loadEvents();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      const matchCat = category === 'All' || ev.category === category;
      const matchQ =
        !q ||
        ev.title?.toLowerCase().includes(q) ||
        ev.venue?.toLowerCase().includes(q) ||
        ev.organization_display_name?.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [events, query, category]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setQuery('');
    setCategory('All');
    setSearchParams({}, { replace: true });
  };

  const content = (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-text-primary">Upcoming Events</h1>
          <p className="text-sm text-text-secondary">
            Showing published upcoming events across MRDU. Past events are automatically hidden.
          </p>
        </div>
        <span className="text-xs font-medium text-text-muted">
          {loading ? 'Loading...' : `${filtered.length} event${filtered.length === 1 ? '' : 's'} found`}
        </span>
      </div>

      {/* Search + Category chips */}
      <div className="card p-4 space-y-3">
        <div className="relative">
          <Search className="h-4 w-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by event title, venue, or club..."
            className="input pl-10"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['All', ...PORTAL_CONFIG.categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                category === cat
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-white text-text-secondary border-border hover:border-primary/40 hover:text-text-primary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid / Loading / Empty */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="card h-72 animate-pulse p-4 space-y-3">
              <div className="h-36 bg-surface-container rounded-lg" />
              <div className="h-4 bg-surface-container rounded w-3/4" />
              <div className="h-3 bg-surface-container rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center space-y-3">
          <CalendarX2 className="h-10 w-10 text-text-muted mx-auto" />
          <h3 className="font-display font-bold text-base text-text-primary">
            No matching events found
          </h3>
          <p className="text-sm text-text-secondary max-w-sm mx-auto">
            {events.length === 0
              ? 'No upcoming events have been published yet. Check back soon!'
              : 'Try adjusting your search query or switching to a different category.'}
          </p>
          {(query || category !== 'All') && (
            <button type="button" onClick={clearFilters} className="btn-secondary mt-2">
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );

  if (isAuthenticated) {
    return <AppShell pageTitle="Browse Events">{content}</AppShell>;
  }

  return (
    <div className="min-h-screen bg-surface-dim flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo to="/" />
          <div className="flex items-center gap-2">
            <Link to="/" className="btn-secondary py-2 px-3 text-xs hidden sm:inline-flex">
              <ArrowLeft className="h-3.5 w-3.5" />
              Home
            </Link>
            <Link to="/student/login" className="btn-primary py-2 px-3.5 text-xs">
              Student Login
            </Link>
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex-1">{content}</main>
    </div>
  );
}
