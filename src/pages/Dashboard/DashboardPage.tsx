import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { DemoBanner } from '@/components/shared/DemoBanner';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/utils/cn';
import { formatDateTime, maskPatientName } from '@/utils/formatters';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-app)]';

function greetingName(displayName: string): string {
  const words = displayName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'there';
  if (/^dr\.?$/i.test(words[0] ?? '') && words.length > 1) return `Dr. ${words[words.length - 1]}`;
  return words[0] ?? 'there';
}

export function DashboardPage() {
  const recordings = useAppStore((s) => s.recordings);
  const analyses = useAppStore((s) => s.analyses);
  const settings = useAppStore((s) => s.settings);

  const stats = React.useMemo(
    () => ({
      recordings: recordings.length,
      analyses: analyses.length,
      flagged: recordings.filter((r) => r.status === 'Flagged').length,
    }),
    [recordings, analyses]
  );

  const recentAnalyses = React.useMemo(
    () =>
      [...analyses]
        .sort((a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime())
        .slice(0, 5),
    [analyses]
  );

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <DemoBanner />

      <header className="space-y-1">
        <p className="text-sm text-[var(--text-secondary)]">Welcome back</p>
        <h1 className="text-2xl font-semibold text-[var(--text-main)]">
          {greetingName(settings.displayName)}
        </h1>
      </header>

      <section
        aria-labelledby="new-analysis-heading"
        className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div className="space-y-1">
          <h2 id="new-analysis-heading" className="text-base font-semibold text-[var(--text-main)]">
            Analyze an ECG
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Upload a recording, review the waveform, then run analysis.
          </p>
        </div>
        <Link
          to="/app/analyze"
          className={cn(
            'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-[var(--text-inverse)] transition-colors hover:bg-[var(--color-primary-dim)]',
            FOCUS_RING
          )}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New analysis
        </Link>
      </section>

      <dl className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="p-4 sm:p-5">
          <dt className="text-xs text-[var(--text-secondary)]">Recordings</dt>
          <dd className="mt-1 font-mono-clinical text-2xl font-semibold text-[var(--text-main)] tabular-nums">
            {stats.recordings}
          </dd>
        </div>
        <div className="p-4 sm:p-5">
          <dt className="text-xs text-[var(--text-secondary)]">Analyses</dt>
          <dd className="mt-1 font-mono-clinical text-2xl font-semibold text-[var(--text-main)] tabular-nums">
            {stats.analyses}
          </dd>
        </div>
        <div className="p-4 sm:p-5">
          <dt className="text-xs text-[var(--text-secondary)]">Flagged</dt>
          <dd
            className={cn(
              'mt-1 font-mono-clinical text-2xl font-semibold tabular-nums',
              stats.flagged > 0 ? 'text-[var(--color-abnormal)]' : 'text-[var(--text-main)]'
            )}
          >
            {stats.flagged}
          </dd>
        </div>
      </dl>

      <section aria-labelledby="recent-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="recent-heading" className="text-base font-semibold text-[var(--text-main)]">
            Recent analyses
          </h2>
          <Link
            to="/app/history"
            className={cn(
              'inline-flex items-center gap-1 rounded-md text-sm font-medium text-[var(--color-primary)] hover:underline',
              FOCUS_RING
            )}
          >
            All history
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {recentAnalyses.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-sm text-[var(--text-secondary)]">
            No analyses yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {recentAnalyses.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/analysis?recordingId=${encodeURIComponent(item.recordingId)}`}
                  className={cn(
                    'flex items-center justify-between gap-4 p-4 transition-colors hover:bg-[var(--bg-surface-muted)]',
                    FOCUS_RING
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--text-main)]">
                      {maskPatientName(item.patientName, settings.privacyMode)}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                      {item.predictedClass} · {formatDateTime(item.analyzedAt)}
                    </p>
                  </div>
                  <RiskBadge level={item.riskLevel} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
