import { FlaskConical } from 'lucide-react';

interface DemoBannerProps {
  compact?: boolean;
  label?: string;
}

export function DemoBanner({
  compact = false,
  label = 'DEMO / SIMULATED DATA — Not for clinical use or diagnosis.',
}: DemoBannerProps) {
  if (compact) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-primary-glow)] bg-[var(--color-primary-subtle)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[var(--color-primary)]">
        <FlaskConical className="h-3 w-3" aria-hidden="true" />
        DEMO
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-primary-glow)] bg-[var(--color-primary-subtle)] px-3.5 py-2 text-xs text-[var(--text-main)]">
      <div className="flex items-center gap-2">
        <FlaskConical className="h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
        <span className="font-medium text-[var(--text-secondary)]">{label}</span>
      </div>
      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--color-primary)]">
        FRONTEND PROTOTYPE
      </span>
    </div>
  );
}
