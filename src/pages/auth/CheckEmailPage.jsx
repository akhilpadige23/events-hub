import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MailCheck, ArrowLeft, RefreshCw, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../contexts/ToastContext';
import { BrandLogo } from '../../components/BrandLogo';

export function CheckEmailPage() {
  const location = useLocation();
  const toast = useToast();
  const email = location.state?.email || '';
  const portalType = location.state?.portalType || 'student';
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    if (!email) {
      toast.error('Please go back to sign up to resend confirmation.');
      return;
    }
    setResending(true);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setResending(false);

    if (error) {
      toast.error(error.message || 'Could not resend email.');
    } else {
      toast.success('Confirmation email sent! Please check your inbox and spam folder.');
    }
  };

  return (
    <div className="min-h-screen bg-surface-dim flex items-center justify-center p-4">
      <div className="card max-w-md w-full p-6 sm:p-8 text-center space-y-5">
        <div className="flex justify-center">
          <BrandLogo to="/" />
        </div>

        <div className="mx-auto h-14 w-14 rounded-2xl bg-primary-soft flex items-center justify-center text-primary">
          <MailCheck className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-text-primary">Check your email to confirm your account</h1>
          <p className="text-sm text-text-secondary leading-relaxed">
            We&apos;ve sent a confirmation link to{' '}
            {email ? <strong className="text-text-primary">{email}</strong> : 'your email address'}.
            Click the link in that email to activate your account and continue to the portal.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface-dim p-3 text-xs text-text-secondary text-left space-y-1">
          <p className="font-semibold text-text-primary">Didn&apos;t receive it?</p>
          <p>• Check your Spam or Junk folder.</p>
          <p>• Make sure you entered the right email address.</p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          {email && (
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="btn-secondary w-full"
            >
              {resending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {resending ? 'Sending...' : 'Resend Confirmation Email'}
            </button>
          )}

          <Link
            to={portalType === 'host' ? '/host/login' : '/student/login'}
            className="btn-primary w-full"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {portalType === 'host' ? 'Host' : 'Student'} Login
          </Link>
        </div>
      </div>
    </div>
  );
}
