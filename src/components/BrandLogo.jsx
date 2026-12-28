import { Link } from 'react-router-dom';
import { PORTAL_CONFIG } from '../config/portal';

/**
 * Custom scalable SVG mark for Events Hub:
 * Minimalist calendar frame combined with connected community hub nodes.
 * Transparent background, compatible with both light and dark modes.
 */
export function EventsHubMark({ className = 'h-9 w-9' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="6"
        y="10"
        width="36"
        height="32"
        rx="8"
        fill="#ff5733"
        fillOpacity="0.12"
        stroke="#ff5733"
        strokeWidth="2.75"
      />
      <path d="M6 18.5H42" stroke="#ff5733" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M16 6.5V13.5" stroke="#ff5733" strokeWidth="2.75" strokeLinecap="round" />
      <path d="M32 6.5V13.5" stroke="#ff5733" strokeWidth="2.75" strokeLinecap="round" />
      <path
        d="M16.5 32.5L24 25.5L31.5 32.5"
        stroke="#ff5733"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 33H28.5"
        stroke="#ff5733"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
      <circle cx="24" cy="25.5" r="3" fill="#ff5733" />
      <circle cx="16.5" cy="32.5" r="2.75" fill="#ff5733" />
      <circle cx="31.5" cy="32.5" r="2.75" fill="#ff5733" />
    </svg>
  );
}

export function BrandLogo({ to = '/', compact = false }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div className="shrink-0 transition-transform duration-150 group-hover:scale-105">
        <EventsHubMark className="h-9 w-9" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display font-bold text-lg text-text-primary tracking-tight">
            {PORTAL_CONFIG.appName}
          </div>
          {PORTAL_CONFIG.subName && (
            <div className="text-[11px] font-medium text-text-secondary">
              {PORTAL_CONFIG.subName}
            </div>
          )}
        </div>
      )}
    </Link>
  );
}
