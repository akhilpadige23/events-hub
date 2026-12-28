import { useState, useEffect } from 'react';
import { Clock, Save, Loader2, ShieldCheck } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';
import { PORTAL_CONFIG } from '../../config/portal';

/**
 * Shown to users with role = 'host_pending'.
 * They cannot create/edit events until an admin sets role = 'host'.
 * They CAN edit their organization profile details here.
 */
export function HostPendingPage() {
  const { profile, refreshProfile } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    organization_name: '',
    host_type: '',
    organization_description: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        phone: profile.phone || '',
        organization_name: profile.organization_name || profile.club_name || '',
        host_type: profile.host_type || '',
        organization_description: profile.organization_description || '',
      });
    }
  }, [profile]);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!profile?.id) return;
    setSaving(true);

    // Note: role is NEVER included in update payload (and blocked by DB trigger too).
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        organization_name: form.organization_name.trim(),
        club_name: form.organization_name.trim(),
        host_type: form.host_type || null,
        organization_description: form.organization_description.trim(),
      })
      .eq('id', profile.id);

    setSaving(false);

    if (error) {
      toast.error(error.message || 'Could not update host profile.');
    } else {
      await refreshProfile();
      toast.success('Host profile updated!');
    }
  };

  return (
    <AppShell pageTitle="Pending Host Approval">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="card p-6 border-amber-200 bg-amber-50/70 space-y-3">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-bold text-amber-950">Your Host Account is Pending Approval</h1>
              <p className="text-sm text-amber-900/90 leading-relaxed">
                Thank you for applying to host events on {PORTAL_CONFIG.appName}. An administrator
                will review your organization details and approve your account. Once approved, your
                Host Dashboard and event creation tools will unlock automatically.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-amber-800 bg-white/70 rounded-lg px-3 py-2 border border-amber-200/70">
            <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0" />
            <span>Event creation is disabled while your status is <strong>host_pending</strong>.</span>
          </div>
        </div>

        <form onSubmit={handleSave} className="card p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-text-primary">Edit Host Profile</h2>
            <p className="text-xs text-text-secondary">
              Keep your organization details accurate to help admins verify your request faster.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Contact Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={update('full_name')}
                className="input"
              />
            </div>
            <div>
              <label className="label">Phone Number</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={update('phone')}
                className="input"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Club / Dept / Org Name</label>
              <input
                type="text"
                required
                value={form.organization_name}
                onChange={update('organization_name')}
                className="input"
              />
            </div>
            <div>
              <label className="label">Host Type</label>
              <select
                required
                value={form.host_type}
                onChange={update('host_type')}
                className="input"
              >
                <option value="">Select type</option>
                {PORTAL_CONFIG.hostTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Short Description</label>
            <textarea
              rows={3}
              required
              value={form.organization_description}
              onChange={update('organization_description')}
              className="input resize-none"
            />
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
