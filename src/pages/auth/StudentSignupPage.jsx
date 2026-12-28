import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../contexts/ToastContext';
import { AuthLayout } from '../../components/AuthLayout';
import { PORTAL_CONFIG } from '../../config/portal';

export function StudentSignupPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    student_id: '',
    department: '',
    year: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const normalizedEmail = form.email.trim().toLowerCase();

    if (
      PORTAL_CONFIG.enforceCollegeDomain &&
      !normalizedEmail.endsWith(`@${PORTAL_CONFIG.collegeEmailDomain}`)
    ) {
      setErrorMsg(`Please use your official @${PORTAL_CONFIG.collegeEmailDomain} college email.`);
      return;
    }

    if (form.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: form.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            requested_role: 'student',
            full_name: form.full_name.trim(),
            student_id: form.student_id.trim().toUpperCase(),
            department: form.department,
            year: form.year,
          },
        },
      });

      if (error) {
        setErrorMsg(error.message || 'Could not create student account.');
        return;
      }

      // If Supabase has email confirmation disabled, user gets a session immediately
      if (data.session) {
        toast.success('Student account created! Welcome to MRDU Portal.');
        navigate('/student/dashboard', { replace: true });
      } else {
        toast.success('Account created! Please check your email to confirm.');
        navigate('/check-email', {
          replace: true,
          state: { email: normalizedEmail, portalType: 'student' },
        });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Something went wrong during sign up.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      portalType="student"
      mode="signup"
      title="Create Student Account"
      subtitle="Register once with your student ID to book seats and collect QR passes."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label htmlFor="s-name" className="label">
            Full Name
          </label>
          <input
            id="s-name"
            type="text"
            required
            value={form.full_name}
            onChange={update('full_name')}
            placeholder="e.g. Aarav Reddy"
            className="input"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="s-email" className="label">
              College Email
            </label>
            <input
              id="s-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={update('email')}
              placeholder={`name@${PORTAL_CONFIG.collegeEmailDomain}`}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="s-id" className="label">
              Student ID / Roll No.
            </label>
            <input
              id="s-id"
              type="text"
              required
              value={form.student_id}
              onChange={update('student_id')}
              placeholder="e.g. 23MRDU1042"
              className="input uppercase"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="s-dept" className="label">
              Department
            </label>
            <select
              id="s-dept"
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
            <label htmlFor="s-year" className="label">
              Year
            </label>
            <select
              id="s-year"
              required
              value={form.year}
              onChange={update('year')}
              className="input"
            >
              <option value="">Select year</option>
              {PORTAL_CONFIG.academicYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="s-password" className="label">
            Password
          </label>
          <div className="relative">
            <input
              id="s-password"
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

        {PORTAL_CONFIG.enforceCollegeDomain && (
          <p className="text-[11px] text-text-muted">
            Restricted to @{PORTAL_CONFIG.collegeEmailDomain} email addresses.
          </p>
        )}

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {submitting ? 'Creating Account...' : 'Create Student Account'}
        </button>
      </form>
    </AuthLayout>
  );
}
