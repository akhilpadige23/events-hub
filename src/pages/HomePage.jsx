import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Sparkles, ShieldCheck, Ticket, Calendar } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { PORTAL_CONFIG, getHomeRouteForRole } from '../config/portal';
import { useAuth } from '../contexts/AuthContext';
import { BrandLogo } from '../components/BrandLogo';
import { EventCard } from '../components/EventCard';

export function HomePage() {
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFeatured() {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }
      const today = new Date().toISOString().split('T')[0];
      let req = supabase
        .from('events_with_stats')
        .select('*')
        .eq('status', 'published')
        .gte('event_date', today)
        .order('event_date', { ascending: true })
        .limit(6);

      if (selectedCategory !== 'All') {
        req = req.eq('category', selectedCategory);
      }

      const { data, error } = await req;
      if (!error && data) setEvents(data);
      setLoading(false);
    }

    loadFeatured();
  }, [selectedCategory]);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedCategory !== 'All') params.set('category', selectedCategory);
    navigate(`/events${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <div className="min-h-screen bg-surface-dim flex flex-col">
      {/* Top navbar */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo to="/" />

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/events"
              className="hidden sm:inline-flex items-center px-3 py-2 text-sm font-medium text-text-secondary hover:text-text-primary transition"
            >
              Events
            </Link>
            {isAuthenticated && role ? (
              <Link to={getHomeRouteForRole(role)} className="btn-primary py-2 px-3.5 text-xs sm:text-sm">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/host/login" className="btn-secondary py-2 px-3 text-xs sm:text-sm">
                  Host Portal
                </Link>
                <Link to="/student/login" className="btn-primary py-2 px-3.5 text-xs sm:text-sm">
                  Student Login
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-white border-b border-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center space-y-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            All MRDU Campus Events in One Place
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-text-primary leading-tight">
            Find What&apos;s Happening on Campus
          </h1>

          <p className="text-base sm:text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            No more missed workshops on WhatsApp or notice boards. Discover upcoming college events,
            reserve your seat online, and carry your instant QR pass.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-2.5 pt-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search hackathons, workshops, fests, sports..."
                className="input pl-10 py-3"
              />
            </div>
            <button type="submit" className="btn-primary py-3 px-6 shrink-0">
              Search Events
            </button>
          </form>

          {/* Category Chips */}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {['All', ...PORTAL_CONFIG.categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold border transition ${
                  selectedCategory === cat
                    ? 'bg-primary text-white border-primary shadow-sm'
                    : 'bg-white text-text-secondary border-border hover:border-primary/50 hover:text-text-primary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Upcoming Events */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16 space-y-6 flex-1">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-text-primary">
              Featured Upcoming Events
            </h2>
            <p className="text-sm text-text-secondary mt-0.5">
              {selectedCategory === 'All'
                ? 'Handpicked events open for registration.'
                : `Upcoming ${selectedCategory} events.`}
            </p>
          </div>
          <Link
            to="/events"
            className="text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card h-72 animate-pulse bg-white p-4 space-y-3">
                <div className="h-36 bg-surface-container rounded-lg" />
                <div className="h-4 bg-surface-container rounded w-3/4" />
                <div className="h-3 bg-surface-container rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="card p-10 text-center space-y-3">
            <Calendar className="h-10 w-10 text-text-muted mx-auto" />
            <h3 className="font-semibold text-text-primary">No upcoming events published yet</h3>
            <p className="text-sm text-text-secondary max-w-md mx-auto">
              {isSupabaseConfigured
                ? 'Check back soon or run supabase/seed.sql in Supabase to load sample campus events.'
                : 'Connect your Supabase anon key in .env to load live campus events.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Link to="/student/signup" className="btn-primary">
                Create Student Account
              </Link>
              <Link to="/host/signup" className="btn-secondary">
                Register as Club / Host
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}

        {/* Dual Portal Callout */}
        <div className="grid md:grid-cols-2 gap-4 pt-8">
          <div className="card p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="h-10 w-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                <Ticket className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-text-primary">For Students</h3>
              <p className="text-sm text-text-secondary">
                Browse events by category, register in one click, and access printable QR passes.
              </p>
            </div>
            <div className="flex gap-2">
              <Link to="/student/signup" className="btn-primary text-xs">
                Student Sign Up
              </Link>
              <Link to="/student/login" className="btn-secondary text-xs">
                Sign In
              </Link>
            </div>
          </div>

          <div className="card p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-lg text-text-primary">
                For Clubs &amp; Departments
              </h3>
              <p className="text-sm text-text-secondary">
                Publish events, cap seats, export CSV rosters, post announcements, and scan QR
                passes at the door.
              </p>
            </div>
            <div className="flex gap-2">
              <Link to="/host/signup" className="btn-primary text-xs">
                Apply as Host
              </Link>
              <Link to="/host/login" className="btn-secondary text-xs">
                Host Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-white py-6 px-4 text-center text-xs text-text-muted">
        © {new Date().getFullYear()} {PORTAL_CONFIG.appName} ({PORTAL_CONFIG.subName}). Built for
        MRDU students, clubs, and departments.
      </footer>
    </div>
  );
}
