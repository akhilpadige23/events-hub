import { useEffect, useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Ticket,
  CalendarDays,
  Compass,
  Search,
  Printer,
  QrCode,
  X,
  MapPin,
  Calendar,
  CheckCircle2,
  Trash2,
  Loader2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { computeStudentPassStats, getLocalDateString } from '../../lib/events';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationsContext';
import { useToast } from '../../contexts/ToastContext';
import { AppShell } from '../../components/AppShell';
import { PORTAL_CONFIG } from '../../config/portal';

export function StudentPassesPage() {
  const { user, profile } = useAuth();
  const { refreshNotifications } = useNotifications();
  const toast = useToast();
  const printRef = useRef(null);

  const [registrations, setRegistrations] = useState([]);
  const [openEventsCount, setOpenEventsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all'); // 'all' | 'upcoming' | 'past'
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedPass, setSelectedPass] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [confirmCancelPass, setConfirmCancelPass] = useState(null);

  const loadData = async () => {
    if (!user?.id) return;
    setLoading(true);
    const todayStr = getLocalDateString(0);

    const [regRes, openRes] = await Promise.all([
      supabase
        .from('registrations')
        .select('*, events(*)')
        .eq('student_id', user.id)
        .eq('status', 'confirmed')
        .order('registered_at', { ascending: false }),
      supabase
        .from('events_with_stats')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'published')
        .gte('event_date', todayStr),
    ]);

    if (!regRes.error && regRes.data) setRegistrations(regRes.data);
    setOpenEventsCount(openRes.count || 0);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    const handleFocus = () => loadData();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const today = getLocalDateString(0);

  const stats = useMemo(
    () => computeStudentPassStats(registrations, openEventsCount),
    [registrations, openEventsCount]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registrations.filter((r) => {
      const ev = r.events;
      if (!ev) return false;
      const isPast = ev.event_date < today;
      if (tab === 'upcoming' && isPast) return false;
      if (tab === 'past' && !isPast) return false;
      if (category !== 'All' && ev.category !== category) return false;
      if (q && !ev.title?.toLowerCase().includes(q) && !ev.venue?.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [registrations, tab, category, search, today]);

  const handleCancel = async (pass) => {
    setCancellingId(pass.id);
    const { error } = await supabase.rpc('cancel_registration', {
      p_registration_id: pass.id,
    });
    setCancellingId(null);
    setConfirmCancelPass(null);

    if (error) {
      toast.error(error.message || 'Could not cancel registration.');
      return;
    }

    toast.success(`Pass for "${pass.events?.title}" cancelled.`);
    if (selectedPass?.id === pass.id) setSelectedPass(null);
    loadData();
    refreshNotifications();
  };

  const handlePrintPass = () => {
    const printContents = printRef.current?.innerHTML;
    if (!printContents) return;
    const win = window.open('', '_blank', 'width=480,height=680');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`
      <html>
        <head>
          <title>Events Hub Event Pass</title>
          <style>
            body { font-family: Inter, system-ui, sans-serif; padding: 24px; color: #0f172a; }
            .pass-box { border: 2px dashed #e2e8f0; border-radius: 16px; padding: 24px; text-align: center; max-width: 360px; margin: 0 auto; }
            h2 { margin: 8px 0 4px; font-size: 20px; }
            p { margin: 4px 0; font-size: 13px; color: #475569; }
            .code { font-family: monospace; font-size: 15px; font-weight: 700; letter-spacing: 1px; margin-top: 12px; color: #ff5733; }
          </style>
        </head>
        <body><div class="pass-box">${printContents}</div></body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 250);
  };

  return (
    <AppShell pageTitle="Student Registrations">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-text-primary">My Passes</h1>
            <p className="text-sm text-text-secondary">
              View your confirmed event passes, QR entry codes, and attendance status.
            </p>
          </div>
          <Link to="/events" className="btn-primary self-start sm:self-auto">
            <Compass className="h-4 w-4" />
            Browse All Events
          </Link>
        </div>

        {/* 3 Stat Cards */}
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
              <p className="text-xs font-medium text-text-secondary">Upcoming in 30 days</p>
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

        {/* Controls: Tabs, Category Dropdown, Search */}
        <div className="card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-surface-container p-1 self-start">
            {[
              { id: 'all', label: 'All' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'past', label: 'Past' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-white text-text-primary shadow-sm'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 flex-1 md:max-w-lg">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input sm:w-40 py-2"
              aria-label="Filter by category"
            >
              <option value="All">All Categories</option>
              {PORTAL_CONFIG.categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search passes..."
                className="input pl-9 py-2"
              />
            </div>
          </div>
        </div>

        {/* Passes List */}
        {loading ? (
          <div className="card p-10 text-center text-sm text-text-secondary flex flex-col items-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            Loading your passes...
          </div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center space-y-3">
            <Ticket className="h-10 w-10 text-text-muted mx-auto" />
            <h3 className="font-display font-bold text-base text-text-primary">No passes found</h3>
            <p className="text-sm text-text-secondary max-w-sm mx-auto">
              {registrations.length === 0
                ? "You haven't registered for any campus events yet."
                : 'No passes match your selected tab, category, or search.'}
            </p>
            <Link to="/events" className="btn-primary inline-flex mt-1">
              Browse All Events
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((pass) => {
              const ev = pass.events;
              const isPast = ev.event_date < today;
              return (
                <div key={pass.id} className="card p-5 flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-surface-container px-2.5 py-0.5 text-[11px] font-semibold text-text-secondary">
                          {ev.category}
                        </span>
                        {pass.checked_in ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Checked In
                          </span>
                        ) : (
                          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                            Confirmed
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/events/${ev.id}`}
                        className="block font-display font-bold text-base text-text-primary hover:text-primary transition truncate"
                      >
                        {ev.title}
                      </Link>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs text-text-secondary">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-text-muted shrink-0" />
                      <span>
                        {new Date(`${ev.event_date}T00:00:00`).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                        {ev.event_time ? ` · ${ev.event_time.slice(0, 5)}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-text-muted shrink-0" />
                      <span className="truncate">{ev.venue}</span>
                    </div>
                    <p className="font-mono text-[11px] text-text-muted pt-1">
                      Pass ID: <strong className="text-text-primary">{pass.qr_code}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-border-subtle">
                    <button
                      type="button"
                      onClick={() => setSelectedPass(pass)}
                      className="btn-primary py-2 px-3 text-xs flex-1"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      View QR Pass
                    </button>
                    {!isPast && !pass.checked_in && (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelPass(pass)}
                        className="btn-secondary py-2 px-3 text-xs text-red-600 hover:bg-red-50 hover:border-red-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* QR Pass Modal (Printable) */}
      {selectedPass && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-sm w-full p-6 space-y-5 relative">
            <button
              type="button"
              onClick={() => setSelectedPass(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-text-muted hover:bg-surface-container hover:text-text-primary"
              aria-label="Close pass modal"
            >
              <X className="h-5 w-5" />
            </button>

            <div ref={printRef} className="text-center space-y-3 pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Events Hub · Event Pass
              </p>
              <h2 className="font-display text-lg font-bold text-text-primary leading-snug">
                {selectedPass.events?.title}
              </h2>
              <p className="text-xs text-text-secondary">
                {selectedPass.events?.event_date} · {selectedPass.events?.event_time?.slice(0, 5)}
                <br />
                {selectedPass.events?.venue}
              </p>

              <div className="mx-auto inline-flex p-4 rounded-2xl border-2 border-dashed border-border bg-white">
                <QRCodeSVG value={selectedPass.qr_code} size={172} level="M" />
              </div>

              <div className="space-y-1">
                <p className="code font-mono text-sm font-bold text-primary tracking-wider">
                  {selectedPass.qr_code}
                </p>
                <p className="text-xs text-text-secondary">
                  {profile?.full_name} {profile?.student_id ? `(${profile.student_id})` : ''}
                </p>
                {selectedPass.checked_in && (
                  <p className="text-xs font-semibold text-emerald-600">
                    ✓ Checked In at{' '}
                    {new Date(selectedPass.checked_in_at).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={handlePrintPass} className="btn-primary flex-1">
                <Printer className="h-4 w-4" />
                Print / Save PDF
              </button>
              <button type="button" onClick={() => setSelectedPass(null)} className="btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      {confirmCancelPass && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card max-w-sm w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-text-primary">Cancel this pass?</h3>
            <p className="text-sm text-text-secondary">
              Your seat for <strong>{confirmCancelPass.events?.title}</strong> will be released for
              other students.
            </p>
            <div className="flex gap-2 justify-end pt-1">
              <button
                type="button"
                onClick={() => setConfirmCancelPass(null)}
                className="btn-secondary text-xs"
              >
                Keep Pass
              </button>
              <button
                type="button"
                disabled={cancellingId === confirmCancelPass.id}
                onClick={() => handleCancel(confirmCancelPass)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {cancellingId === confirmCancelPass.id && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Yes, Cancel Pass
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
