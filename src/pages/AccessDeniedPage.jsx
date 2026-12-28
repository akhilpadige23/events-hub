import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getHomeRouteForRole } from '../config/portal';

export function AccessDeniedPage() {
  const { role, isAuthenticated } = useAuth();
  const location = useLocation();
  const attemptedPath = location.state?.attemptedPath;

  return (
    <div className="min-h-screen bg-surface-dim flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-red-50 flex items-center justify-center text-red-600 border border-red-200">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-text-primary">Access Denied</h1>
          <p className="text-sm text-text-secondary leading-relaxed">
            You don&apos;t have permission to view{' '}
            {attemptedPath ? <code>{attemptedPath}</code> : 'this page'}.
            {role && (
              <>
                {' '}
                Your account role is <strong className="text-text-primary">{role}</strong>.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <Link
            to={isAuthenticated ? getHomeRouteForRole(role) : '/'}
            className="btn-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Go to My Dashboard
          </Link>
          {!isAuthenticated && (
            <Link to="/host/login" className="btn-secondary">
              Host Login
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
