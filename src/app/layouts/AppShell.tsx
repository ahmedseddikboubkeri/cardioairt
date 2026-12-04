import * as React from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  Eye,
  EyeOff,
  HeartPulse,
  History,
  LayoutGrid,
  Menu,
  Search,
  Settings,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';
import { DemoBanner } from '@/components/shared/DemoBanner';
import { ToastRegion } from '@/components/shared/ToastRegion';
import { Dialog } from '@/components/ui/Dialog';
import { maskMrn, maskPatientName } from '@/utils/formatters';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/app', label: 'Dashboard', icon: LayoutGrid },
  { to: '/app/analyze', label: 'New Analysis', icon: Activity },
  { to: '/app/history', label: 'History', icon: History },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    patients,
    recordings,
    settings,
    sidebarCollapsed,
    mobileMenuOpen,
    setSidebarCollapsed,
    setMobileMenuOpen,
    togglePrivacyMode,
  } = useAppStore();

  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchFocused, setSearchFocused] = React.useState(false);
  const [alertsOpen, setAlertsOpen] = React.useState(false);
  const [exitDialogOpen, setExitDialogOpen] = React.useState(false);

  const unsavedChanges = useAppStore((s) => s.unsavedChanges);
  const setUnsavedChanges = useAppStore((s) => s.setUnsavedChanges);

  /** Return Home: keeps analysis state (SPA navigation). Confirms first when edits are unsaved. */
  const requestExitToHome = React.useCallback(() => {
    setAlertsOpen(false);
    setMobileMenuOpen(false);
    if (useAppStore.getState().unsavedChanges) {
      setExitDialogOpen(true);
      return;
    }
    navigate('/');
  }, [navigate, setMobileMenuOpen]);

  const confirmExitToHome = React.useCallback(() => {
    setExitDialogOpen(false);
    setUnsavedChanges(false);
    navigate('/');
  }, [navigate, setUnsavedChanges]);

  const theme = useAppStore((s) => s.settings.theme);
  React.useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  React.useEffect(() => {
    setMobileMenuOpen(false);
    setAlertsOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const matchingPatients = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return patients
      .filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.mrn.toLowerCase().includes(q) ||
          p.primaryDiagnosis.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [patients, searchQuery]);

  const flaggedRecordings = React.useMemo(
    () => recordings.filter((r) => r.status === 'Flagged' || r.status === 'Pending Review'),
    [recordings]
  );

  const initials = settings.displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-main)]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen ? (
        <div
          className="no-print fixed inset-0 z-40 bg-[var(--scene-bg)]/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={cn(
          'no-print fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200',
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64',
          mobileMenuOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-dim)] px-4">
          <NavLink
            to="/"
            onClick={(e) => {
              if (unsavedChanges) {
                e.preventDefault();
                setExitDialogOpen(true);
              }
            }}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-primary-subtle)] border border-[var(--color-primary-glow)]">
              <HeartPulse className="h-5 w-5 text-[var(--color-primary)]" />
            </div>
            {!sidebarCollapsed ? (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-bold tracking-tight text-[var(--text-main)]">
                    CardioAI
                  </span>
                  <span className="rounded border border-[var(--color-primary-glow)] bg-[var(--color-primary-subtle)] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-[var(--color-primary)]">
                    DEMO
                  </span>
                </div>
                <p className="truncate text-[11px] text-[var(--text-muted)]">
                  ECG Research Studio
                </p>
              </div>
            ) : null}
          </NavLink>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] lg:hidden cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                    isActive
                      ? 'bg-[var(--color-primary-subtle)] text-[var(--color-primary)] border border-[var(--color-primary-glow)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-main)] border border-transparent',
                    sidebarCollapsed && 'lg:justify-center lg:px-2'
                  )
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {!sidebarCollapsed ? <span className="truncate">{item.label}</span> : null}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="space-y-2 border-t border-[var(--border-dim)] p-3">
          <button
            type="button"
            onClick={requestExitToHome}
            title="Return to the welcome page"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-dim)] py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-main)] cursor-pointer transition-colors"
          >
            <DoorOpen className="h-4 w-4" />
            <span>Back to Home</span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-dim)] py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-main)] lg:flex cursor-pointer transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div
        className={cn(
          'flex min-h-screen flex-col transition-all duration-200',
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        )}
      >
        {/* Top Header */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-dim)] bg-[var(--bg-surface)]/90 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[var(--border-dim)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Patient Search */}
            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Search synthetic patients, MRN, diagnosis..."
                aria-label="Global patient search"
                className="h-9 w-full rounded-xl border border-[var(--border-dim)] bg-[var(--bg-surface-muted)] pr-3 pl-9 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:border-[var(--color-primary)] transition-colors"
              />
              {searchFocused && matchingPatients.length > 0 ? (
                <div className="absolute top-11 left-0 z-50 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-[var(--shadow-elevated)]">
                  {matchingPatients.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={() => {
                        setSearchQuery('');
                        navigate(`/app/patients/${p.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-[var(--bg-surface-2)] cursor-pointer"
                    >
                      <div>
                        <p className="font-semibold text-[var(--text-main)]">
                          {maskPatientName(p.fullName, settings.privacyMode)}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {maskMrn(p.mrn, settings.privacyMode)} · {p.primaryDiagnosis}
                        </p>
                      </div>
                      <span className="font-mono-clinical text-[11px] text-[var(--color-primary)]">
                        {p.vitals.heartRateBpm} bpm
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <div className="hidden md:block">
              <DemoBanner compact />
            </div>

            <button
              type="button"
              onClick={togglePrivacyMode}
              title={settings.privacyMode ? 'Disable PII Privacy Mask' : 'Enable PII Privacy Mask'}
              aria-label="Toggle privacy mask"
              className={cn(
                'flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer',
                settings.privacyMode
                  ? 'border-[var(--color-primary-glow)] bg-[var(--color-primary-subtle)] text-[var(--color-primary)]'
                  : 'border-[var(--border-dim)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-main)]'
              )}
            >
              {settings.privacyMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              <span className="hidden xl:inline">
                {settings.privacyMode ? 'Masked' : 'Privacy'}
              </span>
            </button>

            {/* Alert Notification Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((v) => !v)}
                aria-label="Open telemetry alerts"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-dim)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-main)] cursor-pointer transition-colors"
              >
                <Bell className="h-4 w-4" />
                {flaggedRecordings.length > 0 ? (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-abnormal)] px-1 text-[10px] font-bold text-white">
                    {flaggedRecordings.length}
                  </span>
                ) : null}
              </button>

              {alertsOpen ? (
                <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 shadow-[var(--shadow-elevated)]">
                  <div className="flex items-center justify-between border-b border-[var(--border-dim)] pb-2">
                    <span className="text-xs font-semibold text-[var(--text-main)]">
                      Simulated Telemetry Queue
                    </span>
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {flaggedRecordings.length} items
                    </span>
                  </div>
                  <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                    {flaggedRecordings.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
                        No flagged recordings in queue.
                      </p>
                    ) : (
                      flaggedRecordings.map((rec) => (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => {
                            setAlertsOpen(false);
                            navigate(`/app/analyze?recordingId=${rec.id}`);
                          }}
                          className="flex w-full items-start justify-between gap-2 rounded-xl p-2 text-left text-xs hover:bg-[var(--bg-surface-2)] cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--text-main)]">
                              {maskPatientName(rec.patientName, settings.privacyMode)}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-secondary)]">
                              {rec.rhythmPattern}
                            </p>
                          </div>
                          <span
                            className={cn(
                              'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                              rec.status === 'Flagged'
                                ? 'bg-[rgba(240,82,82,0.1)] text-[var(--color-abnormal)] border border-[rgba(240,82,82,0.2)]'
                                : 'bg-[rgba(233,162,59,0.1)] text-[var(--color-warning)] border border-[rgba(233,162,59,0.2)]'
                            )}
                          >
                            {rec.status}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Exit / Return Home */}
            <button
              type="button"
              onClick={requestExitToHome}
              title="Exit to the welcome page"
              aria-label="Exit to welcome page"
              className="flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-dim)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors cursor-pointer hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-main)]"
            >
              <DoorOpen className="h-4 w-4" />
              <span className="hidden xl:inline">Exit</span>
            </button>

            {/* Clinician Avatar */}
            <NavLink
              to="/app/settings"
              className="hidden items-center gap-2.5 rounded-xl border border-[var(--border-dim)] py-1 pr-3 pl-1.5 hover:bg-[var(--bg-surface-2)] sm:flex transition-colors"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-primary-subtle)] border border-[var(--color-primary-glow)] text-xs font-semibold text-[var(--color-primary)]">
                {initials || 'MD'}
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold leading-none text-[var(--text-main)]">
                  {settings.displayName}
                </p>
                <p className="mt-0.5 text-[10px] leading-none text-[var(--text-muted)]">
                  {settings.department}
                </p>
              </div>
            </NavLink>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      {/* Exit confirmation: only shown when a page reported unsaved edits */}
      <Dialog
        open={exitDialogOpen}
        onClose={() => setExitDialogOpen(false)}
        title="Leave with unsaved changes?"
        description="Your edits on this page have not been saved yet."
        width="max-w-md"
      >
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Returning home keeps your analysis history and uploaded recordings. Anything typed but not saved on this
          page will be lost.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => setExitDialogOpen(false)}
            className="rounded-md border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold text-[var(--text-main)] transition-colors hover:bg-[var(--bg-surface-2)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            Stay here
          </button>
          <button
            type="button"
            onClick={confirmExitToHome}
            className="rounded-md bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-primary-dim)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          >
            Discard and return home
          </button>
        </div>
      </Dialog>

      <ToastRegion />
    </div>
  );
}
