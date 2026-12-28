import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Building2, Loader2, AlertCircle, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../contexts/ToastContext';
import { AuthLayout } from '../../components/AuthLayout';
import { PORTAL_CONFIG } from '../../config/portal';

export function HostSignupPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    organization_name: '',
    host_type: '',
    organization_description: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    const normalizedEmail = form.email.trim().toLowerCase();

    try {
      // SECURITY: requested_role is strictly 'host_pending'.
      // The Postgres trigger rejects any attempt to self-assign 'host' or 'admin'.
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: form.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            requested_role: 'host_pending',
            full_name: form.full_name.trim(),
            phone: form.phone.trim(),
            organization_name: form.organization_name.trim(),
            club_name: form.organization_name.trim(),
            host_type: form.host_type,
            organization_description: form.organization_description.trim(),
          },
        },
      });

      if (error) {
        setErrorMsg(error.message || 'Could not submit host application.');
        return;
      }

      if (data.session) {
        toast.success('Host request submitted! Awaiting admin approval.');
        navigate('/host/pending', { replace: true });
      } else {
        toast.success('Host account created! Confirm your email to continue.');
        navigate('/check-email', {
          replace: true,
          state: { email: normalizedEmail, portalType: 'host' },
        });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Something went wrong during registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      portalType="host"
      mode="signup"
      title="Apply for a Host Account"
      subtitle="For clubs, departments, student bodies, and faculty organizing MRDU events."
    >
      <div className="rounded-xl border border-border bg-surface-dim p-3 flex items-start gap-2.5 text-xs text-text-secondary">
        <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        <p>
          New host accounts start as <strong>Pending Approval</strong>. Once an admin verifies your
          organization, event creation and management will unlock automatically.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="h-name" className="label">
              Contact Full Name
            </label>
            <input
              id="h-name"
              type="text"
              required
              value={form.full_name}
              onChange={update('full_name')}
              placeholder="e.g. Priya Sharma"
              className="input"
            />
          </div>
          <div>
            <label htmlFor="h-phone" className="label">
              Phone Number
            </label>
            <input
              id="h-phone"
              type="tel"
              required
              value={form.phone}
              onChange={update('phone')}
              placeholder="+91 98765 43210"
              className="input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="h-email" className="label">
            Official Email
          </label>
          <input
            id="h-email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={update('email')}
            placeholder="codingclub@mrdu.edu.in"
            className="input"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="h-org" className="label">
              Club / Dept / Org Name
            </label>
            <input
              id="h-org"
              type="text"
              required
              value={form.organization_name}
              onChange={update('organization_name')}
              placeholder="e.g. MRDU Coding Club"
              className="input"
            />
          </div>
          <div>
            <label htmlFor="h-type" className="label">
              Host Type
            </label>
            <select
              id="h-type"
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
          <label htmlFor="h-desc" className="label">
            Short Organization Description
          </label>
          <textarea
            id="h-desc"
            required
            rows={3}
            value={form.organization_description}
            onChange={update('organization_description')}
            placeholder="Briefly describe your club, department, or the types of events you organize."
            className="input resize-none"
          />
        </div>

        <div>
          <label htmlFor="h-password" className="label">
            Password
          </label>
          <div className="relative">
            <input
              id="h-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={form.password}
              onChange={update('password')}
              placeholder="Minimum 6 characters"
              className="input pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-text-muted hover:text-text-primary"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Building2 className="h-4 w-4" />
          )}
          {submitting ? 'Submitting Request...' : 'Submit Host Registration'}
        </button>
      </form>
    </AuthLayout>
  );
}
