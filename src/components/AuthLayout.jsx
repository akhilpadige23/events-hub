import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

/**
 * Clean centered auth card layout matching screen.png aesthetic.
 */
export function AuthLayout({ title, subtitle, portalType = 'student', mode = 'login', children }) {
  const isHost = portalType === 'host';

  return (
    <div className="min-h-screen bg-surface-dim flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-lg card p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <BrandLogo to="/" />
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
              isHost
                ? 'bg-slate-100 text-slate-700 border-slate-300'
                : 'bg-primary-soft text-primary border-primary/20'
            }`}
          >
            {isHost ? 'Host Portal' : 'Student Portal'}
          </span>
        </div>

        {/* Mode toggle tabs for the current portal */}
        <div className="grid grid-cols-2 rounded-xl bg-surface-container p-1 text-sm font-medium">
          <Link
            to={isHost ? '/host/login' : '/student/login'}
            className={`rounded-lg py-2 text-center transition ${
              mode === 'login'
                ? 'bg-white text-text-primary shadow-sm font-semibold'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Sign In
          </Link>
          <Link
            to={isHost ? '/host/signup' : '/student/signup'}
            className={`rounded-lg py-2 text-center transition ${
              mode === 'signup'
                ? 'bg-white text-text-primary shadow-sm font-semibold'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {isHost ? 'Host Sign Up' : 'Student Sign Up'}
          </Link>
        </div>

        <div className="space-y-1">
          <h1 className="text-xl font-bold text-text-primary">{title}</h1>
          {subtitle && <p className="text-sm text-text-secondary">{subtitle}</p>}
        </div>

        {!isSupabaseConfigured && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <strong>Supabase key not configured yet.</strong> Add{' '}
              <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env</code> and restart{' '}
              <code>npm run dev</code>.
            </div>
          </div>
        )}

        {children}

        <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-text-secondary">
          <span>
            {isHost ? 'Are you a student?' : 'Organizing a club or department event?'}
          </span>
          <Link
            to={isHost ? '/student/login' : '/host/login'}
            className="font-semibold text-primary hover:underline"
          >
            {isHost ? 'Go to Student Login →' : 'Go to Host Portal →'}
          </Link>
        </div>
      </div>
    </div>
  );
}
