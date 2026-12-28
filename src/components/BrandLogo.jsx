import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { PORTAL_CONFIG } from '../config/portal';

export function BrandLogo({ to = '/', compact = false }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center text-white shadow-sm group-hover:bg-primary-hover transition shrink-0">
        <CalendarDays className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display font-bold text-base text-text-primary tracking-tight">
            {PORTAL_CONFIG.subName}
          </div>
          <div className="text-[11px] font-medium text-text-secondary">
            {PORTAL_CONFIG.appName}
          </div>
        </div>
      )}
    </Link>
  );
}
