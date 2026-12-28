import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ROLES } from '../config/portal';

/**
 * Protects routes based on authentication and exact allowed roles.
 * - Unauthenticated -> redirects to appropriate login page (/host/login, /student/login, etc.)
 * - Pending host trying to access approved host routes -> redirects to /host/pending
 * - Wrong role -> redirects to /access-denied
 */
export function ProtectedRoute({ allowedRoles = [], redirectUnauthTo = '/student/login', children }) {
  const { isAuthenticated, role, loading, refreshProfile, signOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-dim">
        <div className="flex flex-col items-center gap-3 text-text-secondary">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
          <p className="text-sm font-medium">Loading your portal...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={redirectUnauthTo} state={{ from: location.pathname }} replace />;
  }

  // If profile is still missing briefly after auth confirmation
  if (!role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-dim p-6">
        <div className="card max-w-md w-full p-6 text-center space-y-4">
          <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" />
          <h2 className="text-base font-semibold">Setting up your account...</h2>
          <p className="text-sm text-text-secondary">
            If this persists, make sure you ran{' '}
            <code className="break-all">supabase/migrations/001_initial_schema.sql</code> in the
            Supabase SQL Editor so your profile row exists.
          </p>
          <div className="flex gap-2 justify-center pt-1">
            <button
              type="button"
              onClick={() => refreshProfile()}
              className="btn-primary text-xs"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => signOut()}
              className="btn-secondary text-xs"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pending host trying to visit approved host dashboard/pages
  if (role === ROLES.HOST_PENDING && allowedRoles.includes(ROLES.HOST) && !allowedRoles.includes(ROLES.HOST_PENDING)) {
    return <Navigate to="/host/pending" replace />;
  }

  // Approved host visiting /host/pending
  if (role === ROLES.HOST && allowedRoles.length === 1 && allowedRoles[0] === ROLES.HOST_PENDING) {
    return <Navigate to="/host/dashboard" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return (
      <Navigate
        to="/access-denied"
        state={{ attemptedPath: location.pathname, allowedRoles }}
        replace
      />
    );
  }

  return children;
}
