import { useEffect, useState } from 'react';
import { Save, Loader2, ShieldCheck } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { supabase } from '../../lib/supabase';
import { PORTAL_CONFIG } from '../../config/portal';

export function StudentProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    full_name: '',
    student_id: '',
    department: '',
    year: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        student_id: profile.student_id || '',
        department: profile.department || '',
        year: profile.year || '',
      });
    }
  }, [profile]);

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!profile?.id) return;
    setSaving(true);

    // Role is never editable from the client (also blocked by DB trigger).
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: form.full_name.trim(),
        student_id: form.student_id.trim().toUpperCase(),
        department: form.department,
        year: form.year,
      })
      .eq('id', profile.id);

    setSaving(false);

    if (error) {
      toast.error(error.message || 'Could not save profile.');
    } else {
      await refreshProfile();
      toast.success('Profile updated!');
    }
  };

  return (
    <AppShell pageTitle="Student Profile">
      <div className="max-w-2xl space-y-6">
        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div>
            <h1 className="font-display text-lg font-bold text-text-primary">My Student Profile</h1>
            <p className="text-xs text-text-secondary">
              Email: <strong>{profile?.email}</strong>
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={update('full_name')}
                className="input"
              />
            </div>
            <div>
              <label className="label">Student ID / Roll No.</label>
              <input
                type="text"
                required
                value={form.student_id}
                onChange={update('student_id')}
                className="input uppercase"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Department</label>
              <select
                required
                value={form.department}
                onChange={update('department')}
                className="input"
              >
                <option value="">Select department</option>
                {PORTAL_CONFIG.departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Year</label>
              <select required value={form.year} onChange={update('year')} className="input">
                <option value="">Select year</option>
                {PORTAL_CONFIG.academicYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>

        <div className="card p-5 bg-surface-dim flex items-start gap-3 text-xs text-text-secondary">
          <ShieldCheck className="h-5 w-5 text-primary shrink-0" />
          <p className="leading-relaxed">
            Want to host events for a club or department? Each email holds a single role. Register
            your official club email at <code>/host/signup</code> so an admin can approve your host
            account.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
