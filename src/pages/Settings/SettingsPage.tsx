import * as React from 'react';
import {
  Activity,
  Bell,
  Check,
  EyeOff,
  Moon,
  RotateCcw,
  Save,
  Shield,
  Sliders,
  Sun,
  UserCog,
} from 'lucide-react';
import { useAppStore, type UserSettings } from '@/store/useAppStore';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';
import { DemoBanner } from '@/components/shared/DemoBanner';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}

function ToggleRow({ checked, onChange, label, description }: ToggleSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-[var(--text-main)]">{label}</p>
        {description ? (
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{description}</p>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]',
          checked
            ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]'
            : 'border-[var(--border-subtle)] bg-slate-300 dark:bg-slate-700'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform',
            checked ? 'translate-x-6' : 'translate-x-1'
          )}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const pushToast = useAppStore((s) => s.pushToast);
  const resetAllDemoData = useAppStore((s) => s.resetAllDemoData);

  const [draft, setDraft] = React.useState<UserSettings>(settings);

  // Keep draft synced if theme or privacyMode is toggled from AppShell header
  React.useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleThemeSelect = (theme: 'light' | 'dark') => {
    setDraft((prev) => ({ ...prev, theme }));
    updateSettings({ theme });
  };

  const handlePrivacyToggle = (privacyMode: boolean) => {
    setDraft((prev) => ({ ...prev, privacyMode }));
    updateSettings({ privacyMode });
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      displayName: draft.displayName.trim() || 'Dr. Marcus Hale',
      roleTitle: draft.roleTitle.trim() || 'Senior Electrophysiologist (Demo)',
      department: draft.department.trim() || 'Cardiology Telemetry',
      theme: draft.theme,
      privacyMode: draft.privacyMode,
      defaultSweepSpeed: draft.defaultSweepSpeed,
      defaultGain: draft.defaultGain,
      showGridByDefault: draft.showGridByDefault,
      notifyCriticalAlerts: draft.notifyCriticalAlerts,
      notifyAnalysisComplete: draft.notifyAnalysisComplete,
      notifyWeeklyDigest: draft.notifyWeeklyDigest,
    });
    pushToast({
      title: 'Preferences Saved',
      description: 'Clinician profile, ECG calibration, and notification preferences updated.',
      variant: 'success',
    });
  };

  const handleResetDemoData = () => {
    resetAllDemoData();
  };

  return (
    <div className="space-y-5">
      <DemoBanner />

      {/* Page Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-main)]">
              Workspace &amp; Telemetry Settings
            </h1>
            <Badge variant="demo">LOCAL BROWSER STORAGE</Badge>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Configure demo clinician identity, clinical theme, PHI privacy masking, default ECG
            calibration, and simulated alert preferences.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={handleResetDemoData}
          className="border-red-200 text-[#DC2626] hover:bg-red-50 dark:border-red-900/60 dark:hover:bg-red-950/30"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Reset All Demo Data</span>
        </Button>
      </div>

      <form onSubmit={handleSavePreferences} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Clinician Profile Card */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <UserCog className="h-4 w-4 text-[var(--color-primary)]" />
                  <span>Clinician Profile (Demo)</span>
                </CardTitle>
                <CardDescription className="mt-1">
                  Displayed on sidebar identity badge and clinician ECG annotations.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="block space-y-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <span>Display Name</span>
                <Input
                  value={draft.displayName}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, displayName: e.target.value }))
                  }
                  placeholder="Dr. Marcus Hale"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <span>Role / Title</span>
                <Input
                  value={draft.roleTitle}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, roleTitle: e.target.value }))
                  }
                  placeholder="Senior Electrophysiologist (Demo)"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <span>Department / Unit</span>
                <Input
                  value={draft.department}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, department: e.target.value }))
                  }
                  placeholder="Cardiology Telemetry"
                />
              </label>
            </CardContent>
          </Card>

          {/* Theme & Privacy Masking Card */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[#06B6D4]" />
                  <span>Appearance &amp; Privacy Masking</span>
                </CardTitle>
                <CardDescription className="mt-1">
                  Switch between Light Clinical and Dark Telemetry modes or mask synthetic patient
                  identifiers.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Light Clinical Theme Card */}
                <button
                  type="button"
                  onClick={() => handleThemeSelect('light')}
                  aria-pressed={draft.theme === 'light'}
                  className={cn(
                    'flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                    draft.theme === 'light'
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]/60 ring-2 ring-[var(--color-primary)]/25 bg-[var(--bg-surface-2)]/30'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 hover:border-[var(--color-primary)]/50'
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[var(--color-primary)] shadow-xs border border-slate-200">
                      <Sun className="h-4 w-4" />
                    </span>
                    {draft.theme === 'light' ? (
                      <Badge variant="primary">
                        <Check className="h-3 w-3" />
                        Active
                      </Badge>
                    ) : null}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-main)]">
                      Light Clinical
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      High-clarity clinical paper grid and bright chart surfaces.
                    </p>
                  </div>
                </button>

                {/* Dark Telemetry Theme Card */}
                <button
                  type="button"
                  onClick={() => handleThemeSelect('dark')}
                  aria-pressed={draft.theme === 'dark'}
                  className={cn(
                    'flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all cursor-pointer',
                    draft.theme === 'dark'
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]/60 ring-2 ring-[var(--color-primary)]/25 bg-[var(--bg-surface-2)]/30'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 hover:border-[var(--color-primary)]/50'
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1220] text-[#22D3EE] shadow-xs border border-slate-700">
                      <Moon className="h-4 w-4" />
                    </span>
                    {draft.theme === 'dark' ? (
                      <Badge variant="primary">
                        <Check className="h-3 w-3" />
                        Active
                      </Badge>
                    ) : null}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-main)]">
                      Dark Telemetry
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      Low-glare ICU bedside console with cyan phosphor trace.
                    </p>
                  </div>
                </button>
              </div>

              <ToggleRow
                checked={draft.privacyMode}
                onChange={handlePrivacyToggle}
                label="Privacy Mask Mode"
                description="Obfuscates synthetic patient names and MRNs across tables, viewers, and reports."
              />

              <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 px-3.5 py-2 text-xs text-[var(--text-secondary)]">
                <EyeOff className="h-3.5 w-3.5 shrink-0 text-[#06B6D4]" />
                <span>
                  Privacy Mode is currently{' '}
                  <strong className="text-[var(--text-main)]">
                    {draft.privacyMode ? 'Enabled' : 'Disabled'}
                  </strong>
                  .
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Default ECG Viewer Calibration Card */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-[var(--color-primary)]" />
                  <span>Default ECG Viewer Calibration</span>
                </CardTitle>
                <CardDescription className="mt-1">
                  Applied whenever a new ECG strip or telemetry viewer initializes.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <span>Default Sweep Speed</span>
                  <Select
                    value={draft.defaultSweepSpeed}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        defaultSweepSpeed: Number(e.target.value) as 12.5 | 25 | 50,
                      }))
                    }
                    aria-label="Default ECG sweep speed"
                    className="font-mono-clinical"
                  >
                    <option value={12.5}>12.5 mm/s (Overview)</option>
                    <option value={25}>25 mm/s (Standard)</option>
                    <option value={50}>50 mm/s (Expanded)</option>
                  </Select>
                </label>

                <label className="block space-y-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <span>Default Voltage Gain</span>
                  <Select
                    value={draft.defaultGain}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        defaultGain: Number(e.target.value) as 5 | 10 | 20,
                      }))
                    }
                    aria-label="Default ECG voltage gain"
                    className="font-mono-clinical"
                  >
                    <option value={5}>5 mm/mV (Half)</option>
                    <option value={10}>10 mm/mV (Standard)</option>
                    <option value={20}>20 mm/mV (Double)</option>
                  </Select>
                </label>
              </div>

              <ToggleRow
                checked={draft.showGridByDefault}
                onChange={(showGridByDefault) =>
                  setDraft((prev) => ({ ...prev, showGridByDefault }))
                }
                label="Show ECG Calibration Grid by Default"
                description="Displays standard 40 ms / 0.1 mV minor and 200 ms / 0.5 mV major grid lines."
              />

              <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 px-3.5 py-2 font-mono-clinical text-xs text-[var(--text-secondary)] tabular-nums">
                <Activity className="h-3.5 w-3.5 text-[#06B6D4]" />
                <span>
                  Preset: {draft.defaultSweepSpeed} mm/s · {draft.defaultGain} mm/mV · Grid{' '}
                  {draft.showGridByDefault ? 'ON' : 'OFF'}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Notification Preferences Card */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#F59E0B]" />
                  <span>Notification Preferences (Demo)</span>
                </CardTitle>
                <CardDescription className="mt-1">
                  Simulated alert routing flags stored locally in browser state.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <ToggleRow
                checked={draft.notifyCriticalAlerts}
                onChange={(notifyCriticalAlerts) =>
                  setDraft((prev) => ({ ...prev, notifyCriticalAlerts }))
                }
                label="Critical Arrhythmia Alerts"
                description="Highlight flagged VTach or ST-segment elevation demo strips in telemetry queue."
              />

              <ToggleRow
                checked={draft.notifyAnalysisComplete}
                onChange={(notifyAnalysisComplete) =>
                  setDraft((prev) => ({ ...prev, notifyAnalysisComplete }))
                }
                label="Simulated Analysis Completion"
                description="Display toast notifications when simulated classification finishes."
              />

              <ToggleRow
                checked={draft.notifyWeeklyDigest}
                onChange={(notifyWeeklyDigest) =>
                  setDraft((prev) => ({ ...prev, notifyWeeklyDigest }))
                }
                label="Weekly Cohort Summary Digest"
                description="Mock digest preference for synthetic telemetry quality metrics."
              />
            </CardContent>
          </Card>
        </div>

        {/* Footer Action Bar */}
        <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs sm:flex-row sm:items-center">
          <p className="text-xs text-[var(--text-secondary)]">
            Changes persist locally in <span className="font-mono-clinical">localStorage</span>{' '}
            for this browser session. Resetting demo data restores default synthetic cohorts.
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleResetDemoData}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset All Demo Data</span>
            </Button>
            <Button type="submit" variant="primary" size="md">
              <Save className="h-4 w-4" />
              <span>Save Preferences</span>
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

