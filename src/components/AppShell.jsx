import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  LogOut,
  Home,
  Calendar,
  Ticket,
  User,
  LayoutDashboard,
  PlusCircle,
  ListChecks,
  ShieldCheck,
  Clock,
  ChevronRight,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { NotificationBell } from './NotificationBell';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { PORTAL_CONFIG, ROLES } from '../config/portal';

function getNavItems(role) {
  if (role === ROLES.HOST) {
    return [
      { to: '/host/dashboard', label: 'Host Dashboard', icon: LayoutDashboard },
      { to: '/host/events', label: 'My Events', icon: ListChecks },
      { to: '/host/events/new', label: 'Create Event', icon: PlusCircle },
      { to: '/events', label: 'Browse Campus Events', icon: Calendar },
      { to: '/host/profile', label: 'Host Profile', icon: User },
    ];
  }
  if (role === ROLES.HOST_PENDING) {
    return [
      { to: '/host/pending', label: 'Approval Status', icon: Clock },
      { to: '/events', label: 'Browse Events', icon: Calendar },
    ];
  }
  if (role === ROLES.ADMIN) {
    return [
      { to: '/admin', label: 'Admin Overview', icon: ShieldCheck },
      { to: '/admin/hosts', label: 'Host Approvals', icon: ListChecks },
      { to: '/events', label: 'All Events', icon: Calendar },
    ];
  }
  // Default: Student
  return [
    { to: '/student/dashboard', label: 'Dashboard', icon: Home },
    { to: '/events', label: 'Browse Events', icon: Calendar },
    { to: '/student/passes', label: 'My Passes', icon: Ticket },
    { to: '/student/profile', label: 'My Profile', icon: User },
  ];
}

function getRoleBadge(role) {
  switch (role) {
    case ROLES.HOST:
      return { label: 'Approved Host', cls: 'bg-primary-soft text-primary border-primary/20' };
    case ROLES.HOST_PENDING:
      return { label: 'Host Pending', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    case ROLES.ADMIN:
      return { label: 'Admin', cls: 'bg-slate-100 text-slate-800 border-slate-300' };
    default:
      return { label: 'Student', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
}

export function AppShell({ pageTitle, children }) {
  const { profile, role, signOut } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [sidebarOpen]);

  const navItems = getNavItems(role);
  const badge = getRoleBadge(role);

  const handleSignOut = async () => {
    const targetLogin = role === ROLES.HOST || role === ROLES.HOST_PENDING ? '/host/login' : '/student/login';
    await signOut();
    toast.success('Signed out successfully.');
    navigate(targetLogin, { replace: true });
  };

  return (
    <div className="min-h-screen bg-surface-dim flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 h-[100dvh] w-64 max-w-[85vw] bg-white border-r border-border flex flex-col transform transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-border flex items-center justify-between shrink-0">
          <BrandLogo to={navItems[0]?.to || '/'} />
          <button
            type="button"
            className="lg:hidden p-1.5 rounded-lg text-text-secondary hover:bg-surface-container"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/host/events' || item.to === '/admin'}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-primary-soft text-primary'
                      : 'text-text-secondary hover:bg-surface-container hover:text-text-primary'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border p-4 space-y-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-surface-container flex items-center justify-center text-xs font-bold text-text-primary uppercase shrink-0">
              {(profile?.full_name || 'U').slice(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text-primary truncate">
                {profile?.full_name || 'User'}
              </p>
              <span
                className={`mt-0.5 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
              >
                {badge.label}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary hover:bg-surface-container hover:text-text-primary transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-border px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-text-secondary hover:bg-surface-container"
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="font-medium text-text-secondary hidden sm:inline">
                {PORTAL_CONFIG.appName}
              </span>
              <ChevronRight className="h-4 w-4 text-text-muted hidden sm:inline shrink-0" />
              <span className="font-semibold text-text-primary truncate">{pageTitle}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
