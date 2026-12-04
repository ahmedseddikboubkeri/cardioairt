import * as React from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

export type KpiTone = 'primary' | 'cyan' | 'normal' | 'warning' | 'abnormal';

export interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  delta?: string;
  deltaTone?: KpiTone;
  icon: React.ReactNode;
  iconTone?: KpiTone;
  className?: string;
}

const ICON_TONE_CLASSES: Record<KpiTone, string> = {
  primary: 'bg-[var(--color-primary-subtle)] text-[var(--color-primary)] border-[var(--color-primary-glow)]',
  cyan:    'bg-[rgba(22,199,178,0.06)] text-[var(--color-primary)] border-[var(--color-primary-glow)]',
  normal:  'bg-[rgba(34,211,165,0.08)] text-[var(--color-normal)] border-[rgba(34,211,165,0.2)]',
  warning: 'bg-[rgba(233,162,59,0.08)] text-[var(--color-warning)] border-[rgba(233,162,59,0.2)]',
  abnormal:'bg-[rgba(240,82,82,0.08)] text-[var(--color-abnormal)] border-[rgba(240,82,82,0.2)]',
};

const DELTA_TONE_CLASSES: Record<KpiTone, string> = {
  primary: 'bg-[var(--color-primary-subtle)] text-[var(--color-primary)]',
  cyan:    'bg-[var(--color-primary-subtle)] text-[var(--color-primary)]',
  normal:  'bg-[rgba(34,211,165,0.08)] text-[var(--color-normal)]',
  warning: 'bg-[rgba(233,162,59,0.08)] text-[var(--color-warning)]',
  abnormal:'bg-[rgba(240,82,82,0.08)] text-[var(--color-abnormal)]',
};

export function KpiCard({
  title,
  value,
  subtitle,
  delta,
  deltaTone = 'primary',
  icon,
  iconTone = 'primary',
  className,
}: KpiCardProps) {
  return (
    <Card className={cn('p-5 transition-shadow hover:shadow-[var(--shadow-elevated)]', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium tracking-wide text-[var(--text-secondary)] uppercase">
            {title}
          </p>
          <p className="mt-2 font-mono-clinical text-2xl font-bold tracking-tight text-[var(--text-main)] tabular-nums sm:text-3xl">
            {value}
          </p>
        </div>
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
            ICON_TONE_CLASSES[iconTone]
          )}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>

      {(delta || subtitle) ? (
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {delta ? (
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                DELTA_TONE_CLASSES[deltaTone]
              )}
            >
              {delta}
            </span>
          ) : null}
          {subtitle ? (
            <span className="truncate text-xs text-[var(--text-secondary)]">{subtitle}</span>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}
