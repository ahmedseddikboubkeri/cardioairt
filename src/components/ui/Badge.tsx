import * as React from 'react';
import { cn } from '@/utils/cn';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'cyan' | 'primary' | 'normal' | 'warning' | 'abnormal' | 'muted' | 'demo' | 'advisory';
}

export function Badge({ className, variant = 'muted', ...props }: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
    primary:
      'bg-[var(--color-primary-subtle)] text-[var(--color-primary)] border border-[var(--color-primary-glow)] font-semibold',
    normal:
      'bg-[rgba(34,211,165,0.08)] text-[var(--color-normal)] border border-[rgba(34,211,165,0.2)]',
    warning:
      'bg-[rgba(233,162,59,0.08)] text-[var(--color-warning)] border border-[rgba(233,162,59,0.2)]',
    abnormal:
      'bg-[rgba(240,82,82,0.08)] text-[var(--color-abnormal)] border border-[rgba(240,82,82,0.2)]',
    advisory:
      'bg-[rgba(96,165,250,0.08)] text-[var(--color-advisory)] border border-[rgba(96,165,250,0.2)]',
    default:
      'bg-[var(--bg-surface-2)] text-[var(--text-secondary)] border border-[var(--border-dim)]',
    cyan:
      'bg-[var(--color-cyan-subtle)] text-[var(--color-cyan)] border border-[var(--color-cyan-border)]',
    muted:
      'bg-[var(--bg-surface-2)] text-[var(--text-secondary)] border border-[var(--border-dim)]',
    demo:
      'bg-[rgba(22,199,178,0.06)] text-[var(--color-primary)] border border-[var(--color-primary-glow)] font-mono text-[10px] uppercase tracking-widest',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] leading-none',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
