import { useEffect, useState } from 'react';
import { Save, Loader2 } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';
import { PORTAL_CONFIG } from '../../config/portal';

export function HostProfilePage() {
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
    <AppShell pageTitle="Host Profile">
      <div className="max-w-2xl">
        <form onSubmit={handleSave} className="card p-6 space-y-4">
          <div>
            <h1 className="font-display text-lg font-bold text-text-primary">Organization Profile</h1>
            <p className="text-xs text-text-secondary">
              Official Email: <strong>{profile?.email}</strong>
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
                <option value="">Select host type</option>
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
              rows={4}
              required
              value={form.organization_description}
              onChange={update('organization_description')}
              className="input resize-none"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Save Host Profile'}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
