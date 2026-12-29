import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, AlertCircle, Send } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';
import { getLocalDateString } from '../../lib/events';
import { PORTAL_CONFIG } from '../../config/portal';

function toDatetimeLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function HostEventFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Technical',
    event_date: '',
    event_time: '10:00',
    venue: '',
    registration_deadline: '',
    total_seats: 60,
    image_url: '',
  });
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewFailed, setPreviewFailed] = useState(false);

  const today = getLocalDateString(0);
  const deadlineDate = form.registration_deadline ? form.registration_deadline.split('T')[0] : '';
  const deadlineAfterEvent = Boolean(form.event_date && deadlineDate && deadlineDate > form.event_date);
  const eventDateInPast = Boolean(!isEditing && form.event_date && form.event_date < today);

  useEffect(() => {
    if (!isEditing) return;
    async function load() {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .eq('host_id', user?.id)
        .maybeSingle();

      if (error || !data) {
        toast.error('Event not found or you do not have permission to edit it.');
        navigate('/host/events', { replace: true });
        return;
      }

      setForm({
        title: data.title || '',
        description: data.description || '',
        category: data.category || 'Technical',
        event_date: data.event_date || '',
        event_time: data.event_time ? data.event_time.slice(0, 5) : '10:00',
        venue: data.venue || '',
        registration_deadline: toDatetimeLocal(data.registration_deadline),
        total_seats: data.total_seats || 60,
        image_url: data.image_url || '',
      });
      setLoading(false);
    }
    load();
  }, [id, isEditing, user?.id, navigate, toast]);

  const update = (field) => (e) => {
    const value = e.target.value;
    if (field === 'image_url') setPreviewFailed(false);
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const validate = () => {
    if (form.title.trim().length < 3) return 'Event title must be at least 3 characters.';
    if (!form.event_date) return 'Please choose an event date.';
    if (!isEditing && form.event_date < today) return 'Event date must be today or in the future.';
    if (!form.venue.trim()) return 'Please enter the venue.';
    if (Number(form.total_seats) <= 0) return 'Total seats must be greater than 0.';
    if (!form.registration_deadline) return 'Please set a registration deadline.';
    if (deadlineDate > form.event_date) {
      return 'Registration deadline must be on or before the event date.';
    }
    return '';
  };

  const handleSave = async (targetStatus) => {
    setErrorMsg('');
    const err = validate();
    if (err) {
      setErrorMsg(err);
      return;
    }

    setSaving(true);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      event_date: form.event_date,
      event_time: form.event_time,
      venue: form.venue.trim(),
      registration_deadline: new Date(form.registration_deadline).toISOString(),
      total_seats: Number(form.total_seats),
      image_url: form.image_url.trim() || null,
      status: targetStatus,
    };

    const result = isEditing
      ? await supabase.from('events').update(payload).eq('id', id)
      : await supabase.from('events').insert({ ...payload, host_id: user.id });

    setSaving(false);

    if (result.error) {
      setErrorMsg(result.error.message || 'Failed to save event.');
      return;
    }

    toast.success(
      targetStatus === 'published'
        ? isEditing
          ? 'Event updated and published!'
          : 'Event published! Students can now register.'
        : 'Event saved as draft.'
    );
    navigate('/host/events');
  };

  if (loading) {
    return (
      <AppShell pageTitle={isEditing ? 'Edit Event' : 'Create Event'}>
        <div className="card p-10 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell pageTitle={isEditing ? 'Edit Event' : 'Create Event'}>
      <div className="max-w-3xl space-y-5">
        <Link
          to="/host/events"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Events
        </Link>

        <div className="card p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="font-display text-xl font-bold text-text-primary">
              {isEditing ? 'Edit Event' : 'Create New Event'}
            </h1>
            <p className="text-xs text-text-secondary mt-0.5">
              Fill in the details below. Publish immediately or save as a draft.
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="label">Event Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={update('title')}
              placeholder="e.g. AI & Robotics Workshop 2027"
              className="input"
            />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={update('description')}
              placeholder="Share agenda, prerequisites, prizes, or speakers..."
              className="input resize-y"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Category</label>
              <select value={form.category} onChange={update('category')} className="input">
                {PORTAL_CONFIG.categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Total Seats</label>
              <input
                type="number"
                min={1}
                required
                value={form.total_seats}
                onChange={update('total_seats')}
                className="input"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Event Date</label>
              <input
                type="date"
                required
                min={isEditing ? undefined : today}
                value={form.event_date}
                onChange={update('event_date')}
                className={`input ${eventDateInPast ? 'border-red-400 focus:border-red-500' : ''}`}
              />
              {eventDateInPast ? (
                <p className="mt-1 text-xs text-red-600">
                  Event date must be today ({today}) or later.
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-text-muted">
                  Choose when the event takes place.
                </p>
              )}
            </div>
            <div>
              <label className="label">Start Time</label>
              <input
                type="time"
                required
                value={form.event_time}
                onChange={update('event_time')}
                className="input"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Venue</label>
              <input
                type="text"
                required
                value={form.venue}
                onChange={update('venue')}
                placeholder="e.g. Seminar Hall 2, Block A"
                className="input"
              />
            </div>
            <div>
              <label className="label">Registration Deadline</label>
              <input
                type="datetime-local"
                required
                max={form.event_date ? `${form.event_date}T23:59` : undefined}
                value={form.registration_deadline}
                onChange={update('registration_deadline')}
                className={`input ${deadlineAfterEvent ? 'border-red-400 focus:border-red-500' : ''}`}
              />
              {deadlineAfterEvent ? (
                <p className="mt-1 text-xs text-red-600">
                  Deadline must be on or before {form.event_date}.
                </p>
              ) : (
                <p className="mt-1 text-[11px] text-text-muted">
                  {form.event_date
                    ? `Must be on or before ${form.event_date} (23:59).`
                    : 'Must be on or before the event date.'}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="label">Banner Image URL (Optional)</label>
            <input
              type="url"
              value={form.image_url}
              onChange={update('image_url')}
              placeholder="https://images.unsplash.com/..."
              className="input"
            />
            {form.image_url && (
              <div className="mt-2 h-36 rounded-xl overflow-hidden border border-border bg-gradient-to-br from-slate-800 via-slate-700 to-primary/70 flex items-center justify-center">
                {!previewFailed ? (
                  <img
                    src={form.image_url}
                    alt="Banner preview"
                    className="h-full w-full object-cover"
                    onError={() => setPreviewFailed(true)}
                  />
                ) : (
                  <p className="px-4 text-center text-xs text-white/90">
                    Could not load this image URL. A clean fallback banner will be shown on event cards and details.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row justify-end gap-2.5 pt-3 border-t border-border">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="btn-secondary"
            >
              <Save className="h-4 w-4" />
              Save as Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('published')}
              className="btn-primary"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Publish Event'}
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
