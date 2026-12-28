import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  QrCode,
  Megaphone,
  CheckCircle2,
  Loader2,
  Send,
  Users,
} from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';

export function HostEventRegistrationsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [roster, setRoster] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  const [checkInCode, setCheckInCode] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);

  const [announcementMsg, setAnnouncementMsg] = useState('');
  const [postingAnn, setPostingAnn] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [evRes, rosterRes, annRes] = await Promise.all([
      supabase.from('events_with_stats').select('*').eq('id', id).maybeSingle(),
      supabase.rpc('get_event_registrations', { p_event_id: id }),
      supabase
        .from('announcements')
        .select('*')
        .eq('event_id', id)
        .order('created_at', { ascending: false }),
    ]);

    if (evRes.data) setEvent(evRes.data);
    if (rosterRes.error) {
      toast.error(rosterRes.error.message || 'Access denied.');
    } else {
      setRoster(rosterRes.data || []);
    }
    if (annRes.data) setAnnouncements(annRes.data);
    setLoading(false);
  }, [id, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const confirmedRows = roster.filter((r) => r.status === 'confirmed');
  const checkedInCount = confirmedRows.filter((r) => r.checked_in).length;
  const attendancePct =
    confirmedRows.length > 0 ? Math.round((checkedInCount / confirmedRows.length) * 100) : 0;

  const handleCheckIn = async (e, overrideCode) => {
    if (e) e.preventDefault();
    const code = (overrideCode ?? checkInCode).trim();
    if (!code) return;

    setCheckingIn(true);
    const { data, error } = await supabase.rpc('check_in_registration', {
      p_event_id: id,
      p_code: code,
    });
    setCheckingIn(false);

    if (error) {
      toast.error(error.message || 'Check-in failed.');
      return;
    }

    if (data?.already_checked_in) {
      toast.info(`${data.student_name || 'Student'} was already checked in.`);
    } else {
      toast.success(`Checked in ${data.student_name || 'Student'} (${data.qr_code})!`);
    }
    setCheckInCode('');
    loadData();
  };

  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    if (!announcementMsg.trim()) return;
    setPostingAnn(true);

    const { error } = await supabase.from('announcements').insert({
      event_id: id,
      host_id: user.id,
      message: announcementMsg.trim(),
    });
    setPostingAnn(false);

    if (error) {
      toast.error(error.message || 'Could not post announcement.');
      return;
    }

    toast.success('Announcement posted and registered students notified!');
    setAnnouncementMsg('');
    loadData();
  };

  const handleExportCsv = () => {
    if (roster.length === 0) {
      toast.info('No registrations to export yet.');
      return;
    }
    const headers = [
      'Student Name',
      'Email',
      'Student ID',
      'Department',
      'Year',
      'Status',
      'Pass QR Code',
      'Checked In',
      'Checked In At',
      'Registered At',
    ];
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = roster.map((r) =>
      [
        r.full_name,
        r.email,
        r.student_id,
        r.department,
        r.year,
        r.status,
        r.qr_code,
        r.checked_in ? 'Yes' : 'No',
        r.checked_in_at ? new Date(r.checked_in_at).toISOString() : '',
        r.registered_at ? new Date(r.registered_at).toISOString() : '',
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeTitle = (event?.title || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `${safeTitle}-registrations.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported!');
  };

  return (
    <AppShell pageTitle="Event Registrations">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <Link
              to="/host/events"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to My Events
            </Link>
            <h1 className="font-display text-2xl font-bold text-text-primary">
              {event?.title || 'Event Registrations'}
            </h1>
            {event && (
              <p className="text-sm text-text-secondary">
                {event.event_date} · {event.venue} · {confirmedRows.length} / {event.total_seats}{' '}
                confirmed
              </p>
            )}
          </div>
          <button type="button" onClick={handleExportCsv} className="btn-secondary self-start sm:self-auto">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        {/* Analytics & Check-in row */}
        <div className="grid lg:grid-cols-2 gap-4">
          {/* QR Check-in */}
          <form onSubmit={handleCheckIn} className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-text-primary flex items-center gap-2">
                <QrCode className="h-4 w-4 text-primary" />
                Check-In Student Pass
              </h2>
              <span className="text-xs font-semibold text-emerald-700">
                {checkedInCount} / {confirmedRows.length} ({attendancePct}%)
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={checkInCode}
                onChange={(e) => setCheckInCode(e.target.value)}
                placeholder="Enter Pass QR code (e.g. MRDU-...) or Registration ID"
                className="input py-2 text-xs font-mono"
              />
              <button type="submit" disabled={checkingIn} className="btn-primary py-2 px-4 text-xs shrink-0">
                {checkingIn ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Check In'}
              </button>
            </div>
            <div className="h-2 rounded-full bg-surface-container overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${attendancePct}%` }}
              />
            </div>
          </form>

          {/* Post Announcement */}
          <form onSubmit={handlePostAnnouncement} className="card p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-text-primary flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-primary" />
              Notify Registered Students
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={announcementMsg}
                onChange={(e) => setAnnouncementMsg(e.target.value)}
                placeholder="e.g. Venue shifted to Auditorium Hall B."
                className="input py-2 text-xs"
              />
              <button type="submit" disabled={postingAnn} className="btn-primary py-2 px-4 text-xs shrink-0">
                {postingAnn ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Post
              </button>
            </div>
            {announcements.length > 0 && (
              <p className="text-[11px] text-text-muted truncate">
                Latest: &ldquo;{announcements[0].message}&rdquo;
              </p>
            )}
          </form>
        </div>

        {/* Roster Table */}
        <div className="card overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <span className="text-sm font-bold text-text-primary flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Registered Students ({roster.length})
            </span>
          </div>

          {loading ? (
            <div className="p-10 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
            </div>
          ) : roster.length === 0 ? (
            <div className="p-10 text-center text-sm text-text-secondary">
              No students have registered for this event yet.
            </div>
          ) : (
            <table className="w-full text-sm text-left min-w-[760px]">
              <thead className="bg-surface-dim border-b border-border text-xs font-semibold text-text-secondary uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Pass Code</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Check-In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {roster.map((r) => (
                  <tr key={r.registration_id} className="hover:bg-surface-dim/60">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-text-primary">{r.full_name}</div>
                      <div className="text-xs text-text-muted">{r.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      {r.student_id || '—'}
                      <div className="text-text-muted">{r.year || ''}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-text-primary">{r.qr_code}</td>
                    <td className="px-4 py-3 text-xs text-text-secondary whitespace-nowrap">
                      {new Date(r.registered_at).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                          r.status === 'confirmed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.checked_in ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Checked In
                        </span>
                      ) : r.status === 'confirmed' ? (
                        <button
                          type="button"
                          onClick={() => handleCheckIn(null, r.qr_code)}
                          className="btn-secondary py-1 px-2.5 text-xs"
                        >
                          Mark Present
                        </button>
                      ) : (
                        <span className="text-xs text-text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppShell>
  );
}
