import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  ArrowLeft,
  CheckCircle2,
  Megaphone,
  Loader2,
  AlertCircle,
  Ticket,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getEventFallbackImage, getLocalDateString } from '../lib/events';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationsContext';
import { useToast } from '../contexts/ToastContext';
import { AppShell } from '../components/AppShell';
import { BrandLogo } from '../components/BrandLogo';
import { ROLES } from '../config/portal';

export function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user, role } = useAuth();
  const { refreshNotifications } = useNotifications();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [existingReg, setExistingReg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [bannerSrc, setBannerSrc] = useState('');
  const [bannerFailed, setBannerFailed] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [evRes, annRes] = await Promise.all([
      supabase.from('events_with_stats').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('announcements')
        .select('*')
        .eq('event_id', id)
        .order('created_at', { ascending: false }),
    ]);

    if (evRes.data) {
      setEvent(evRes.data);
      const fallback = getEventFallbackImage(evRes.data.category);
      setBannerSrc(evRes.data.image_url || fallback);
      setBannerFailed(false);
    }
    if (annRes.data) setAnnouncements(annRes.data);

    if (user?.id) {
      const { data: regData } = await supabase
        .from('registrations')
        .select('*')
        .eq('event_id', id)
        .eq('student_id', user.id)
        .maybeSingle();
      setExistingReg(regData || null);
    } else {
      setExistingReg(null);
    }

    setLoading(false);
  }, [id, user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRegister = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in as a student to register for this event.');
      navigate('/student/login');
      return;
    }

    setRegistering(true);
    const { data, error } = await supabase.rpc('register_for_event', {
      p_event_id: id,
    });
    setRegistering(false);

    if (error) {
      toast.error(error.message || 'Could not complete registration.');
      return;
    }

    setExistingReg(data);
    toast.success(`Seat confirmed! Pass ID: ${data.qr_code}`);
    loadData();
    refreshNotifications();
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="card p-12 flex flex-col items-center gap-3 text-text-secondary">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="text-sm">Loading event details...</p>
        </div>
      );
    }

    if (!event) {
      return (
        <div className="card p-12 text-center space-y-3">
          <AlertCircle className="h-10 w-10 text-text-muted mx-auto" />
          <h2 className="font-display font-bold text-lg text-text-primary">Event not found</h2>
          <p className="text-sm text-text-secondary">
            This event may have been removed or is not yet published.
          </p>
          <Link to="/events" className="btn-primary inline-flex">
            Browse All Events
          </Link>
        </div>
      );
    }

    const today = getLocalDateString(0);
    const isPastEvent = event.event_date < today;
    const isDeadlinePassed = new Date(event.registration_deadline).getTime() < Date.now();
    const fallbackBanner = getEventFallbackImage(event.category);
    const seatsLeft = event.seats_left ?? Math.max(0, event.total_seats - (event.confirmed_count || 0));
    const isFull = seatsLeft <= 0;
    const isRegistered = existingReg?.status === 'confirmed';
    const isDraft = event.status !== 'published';

    const formattedDate = new Date(`${event.event_date}T00:00:00`).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const formattedDeadline = new Date(event.registration_deadline).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    let ctaElement;
    if (isRegistered) {
      ctaElement = (
        <div className="space-y-2.5">
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2 text-sm text-emerald-800 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>You&apos;re registered! Pass: {existingReg.qr_code}</span>
          </div>
          {role === ROLES.STUDENT && (
            <Link to="/student/passes" className="btn-primary w-full">
              <Ticket className="h-4 w-4" />
              View QR Pass in My Passes
            </Link>
          )}
        </div>
      );
    } else if (isDraft) {
      ctaElement = (
        <button disabled className="btn-secondary w-full cursor-not-allowed">
          Draft — Not Open Yet
        </button>
      );
    } else if (isPastEvent || isDeadlinePassed) {
      ctaElement = (
        <button disabled className="btn-secondary w-full cursor-not-allowed text-red-600 border-red-200 bg-red-50">
          Registration Closed
        </button>
      );
    } else if (isFull) {
      ctaElement = (
        <button disabled className="btn-secondary w-full cursor-not-allowed text-red-600 border-red-200 bg-red-50">
          Event Full
        </button>
      );
    } else {
      ctaElement = (
        <button
          type="button"
          onClick={handleRegister}
          disabled={registering}
          className="btn-primary w-full py-3"
        >
          {registering ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ticket className="h-4 w-4" />}
          {registering
            ? 'Booking your seat...'
            : isAuthenticated
            ? 'Register for This Event'
            : 'Sign In to Register'}
        </button>
      );
    }

    return (
      <div className="space-y-6">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-primary transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>

        {/* Banner */}
        <div className="card overflow-hidden">
          <div className="relative h-56 sm:h-72 lg:h-80 bg-gradient-to-br from-slate-900 via-slate-800 to-primary/80">
            {!bannerFailed && bannerSrc && (
              <img
                src={bannerSrc}
                alt={event.title}
                onError={() => {
                  if (bannerSrc !== fallbackBanner) {
                    setBannerSrc(fallbackBanner);
                  } else {
                    setBannerFailed(true);
                  }
                }}
                className="h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/25 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold">
                  {event.category}
                </span>
                {event.organization_display_name && (
                  <span className="rounded-full bg-white/20 backdrop-blur px-3 py-1 text-xs font-medium">
                    Hosted by {event.organization_display_name}
                  </span>
                )}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
                {event.title}
              </h1>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 items-start">
          {/* Left details & announcements */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-text-primary">About This Event</h2>
              <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
                {event.description || 'No description provided yet.'}
              </p>
            </div>

            <div className="card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-primary" />
                <h2 className="font-display text-lg font-bold text-text-primary">Announcements</h2>
              </div>
              {announcements.length === 0 ? (
                <p className="text-sm text-text-muted">No announcements from the host yet.</p>
              ) : (
                <div className="space-y-3">
                  {announcements.map((a) => (
                    <div key={a.id} className="rounded-xl bg-surface-dim border border-border p-3.5 space-y-1">
                      <p className="text-sm text-text-primary leading-relaxed">{a.message}</p>
                      <p className="text-[11px] text-text-muted">
                        {new Date(a.created_at).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right sticky registration card */}
          <aside className="card p-5 space-y-5 lg:sticky lg:top-24">
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <Calendar className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-text-muted font-medium">Event Date</p>
                  <p className="font-semibold text-text-primary">{formattedDate}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-text-muted font-medium">Start Time</p>
                  <p className="font-semibold text-text-primary">
                    {event.event_time ? event.event_time.slice(0, 5) : 'TBA'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-text-muted font-medium">Venue</p>
                  <p className="font-semibold text-text-primary">{event.venue}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <div className="w-full">
                  <p className="text-xs text-text-muted font-medium">Seats Availability</p>
                  <p className={`font-semibold ${isFull ? 'text-red-600' : 'text-text-primary'}`}>
                    {seatsLeft} left of {event.total_seats}
                  </p>
                  <div className="mt-1.5 h-2 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isFull ? 'bg-red-500' : 'bg-primary'
                      }`}
                      style={{
                        width: `${Math.min(100, ((event.total_seats - seatsLeft) / Math.max(1, event.total_seats)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-3 text-xs text-text-secondary">
              Registration deadline:{' '}
              <strong className={isDeadlinePassed ? 'text-red-600' : 'text-text-primary'}>
                {formattedDeadline}
              </strong>
            </div>

            {ctaElement}
          </aside>
        </div>
      </div>
    );
  };

  if (isAuthenticated) {
    return <AppShell pageTitle="Event Details">{renderContent()}</AppShell>;
  }

  return (
    <div className="min-h-screen bg-surface-dim flex flex-col">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo to="/" />
          <Link to="/student/login" className="btn-primary py-2 px-3.5 text-xs">
            Student Login
          </Link>
        </div>
      </header>
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 flex-1">{renderContent()}</main>
    </div>
  );
}
