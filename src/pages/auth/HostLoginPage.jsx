import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, LogIn, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { AuthLayout } from '../../components/AuthLayout';
import { getHomeRouteForRole, ROLES } from '../../config/portal';

export function HostLoginPage() {
  const navigate = useNavigate();
  const { fetchProfile, signOut, profileError } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [wrongPortalMsg, setWrongPortalMsg] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setWrongPortalMsg(false);
    setSubmitting(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        if (error.message?.toLowerCase().includes('email not confirmed')) {
          setErrorMsg('Please confirm your official email address first. Check your inbox.');
        } else {
          setErrorMsg(error.message || 'Invalid email or password.');
        }
        return;
      }

      const profile = await fetchProfile(data.user.id);
      if (!profile) {
        const { error: checkErr } = await supabase
          .from('profiles')
          .select('id')
          .eq('id', data.user.id)
          .maybeSingle();
        setErrorMsg(
          checkErr
            ? `Database error: ${checkErr.message}`
            : 'No profile row found for this account in public.profiles. Run the SQL backfill in Supabase SQL Editor.'
        );
        return;
      }

      if (profile.role === ROLES.STUDENT) {
        await signOut();
        setWrongPortalMsg(true);
        return;
      }

      toast.success(
        profile.role === ROLES.HOST_PENDING
          ? 'Signed in. Your host account is awaiting admin approval.'
          : `Welcome back, ${profile.organization_name || profile.full_name}!`
      );
      navigate(getHomeRouteForRole(profile.role), { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      portalType="host"
      mode="login"
      title="Host Sign In"
      subtitle="Manage your club or department events, registrations, and QR check-ins."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {wrongPortalMsg && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900 space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
              <p>
                This email belongs to a <strong>Student</strong> account. Please use the{' '}
                <strong>Student Login</strong> page.
              </p>
            </div>
            <Link
              to="/student/login"
              className="inline-flex items-center text-xs font-semibold text-primary hover:underline pl-6"
            >
              Go to Student Login →
            </Link>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label htmlFor="host-email" className="label">
            Official Email
          </label>
          <input
            id="host-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="club@mrdu.edu.in"
            className="input"
          />
        </div>

        <div>
          <label htmlFor="host-password" className="label">
            Password
          </label>
          <div className="relative">
            <input
              id="host-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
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
            <LogIn className="h-4 w-4" />
          )}
          {submitting ? 'Signing in...' : 'Sign In to Host Portal'}
        </button>
      </form>
    </AuthLayout>
  );
}
