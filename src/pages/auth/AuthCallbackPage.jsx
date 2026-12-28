import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { getHomeRouteForRole } from '../../config/portal';
import { useToast } from '../../contexts/ToastContext';

/**
 * Handles Supabase email-confirmation redirects.
 * Waits for session exchange, fetches profile role, and routes user accordingly.
 */
export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { fetchProfile } = useAuth();
  const toast = useToast();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function handleCallback() {
      try {
        const params = new URLSearchParams(window.location.search);
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const errDesc = params.get('error_description') || hashParams.get('error_description');

        if (errDesc) {
          if (active) setError(decodeURIComponent(errDesc.replace(/\+/g, ' ')));
          return;
        }

        // Wait briefly for Supabase detectSessionInUrl to finish parsing tokens
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          if (active) setError(sessionError.message);
          return;
        }

        if (!session?.user) {
          if (active) {
            setError('Email confirmed! Please sign in to access your dashboard.');
          }
          return;
        }

        const profile = await fetchProfile(session.user.id);
        if (!active) return;

        toast.success('Email confirmed! Welcome to MRDU Portal.');
        navigate(getHomeRouteForRole(profile?.role), { replace: true });
      } catch (err) {
        if (active) setError(err.message || 'Could not complete email confirmation.');
      }
    }

    handleCallback();
    return () => {
      active = false;
    };
  }, [fetchProfile, navigate, toast]);

  return (
    <div className="min-h-screen bg-surface-dim flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-6 sm:p-8 text-center space-y-4">
        {error ? (
          <>
            <AlertCircle className="h-10 w-10 text-primary mx-auto" />
            <h1 className="text-lg font-bold text-text-primary">Confirmation Update</h1>
            <p className="text-sm text-text-secondary">{error}</p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
              <Link to="/student/login" className="btn-primary">
                Student Login
              </Link>
              <Link to="/host/login" className="btn-secondary">
                Host Login
              </Link>
            </div>
          </>
        ) : (
          <>
            <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
            <h1 className="text-lg font-bold text-text-primary">Confirming your account...</h1>
            <p className="text-sm text-text-secondary">
              Redirecting you to the right portal dashboard.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
