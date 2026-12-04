import { cn } from '@/utils/cn';

type RiskLevel = 'Normal' | 'Borderline' | 'Abnormal' | 'Critical' | 'Unknown';

interface RiskBadgeProps {
  level: RiskLevel | string;
  className?: string;
}

const styles: Record<string, { dot: string; text: string; bg: string; border: string }> = {
  Normal: {
    dot: 'bg-[var(--color-normal)]',
    text: 'text-[var(--color-normal)]',
    bg: 'bg-[rgba(34,211,165,0.08)]',
    border: 'border-[rgba(34,211,165,0.2)]',
  },
  Borderline: {
    dot: 'bg-[var(--color-warning)]',
    text: 'text-[var(--color-warning)]',
    bg: 'bg-[rgba(233,162,59,0.08)]',
    border: 'border-[rgba(233,162,59,0.2)]',
  },
  Abnormal: {
    dot: 'bg-[var(--color-abnormal)]',
    text: 'text-[var(--color-abnormal)]',
    bg: 'bg-[rgba(240,82,82,0.08)]',
    border: 'border-[rgba(240,82,82,0.2)]',
  },
  Critical: {
    dot: 'bg-[#C0392B]',
    text: 'text-[#F87171]',
    bg: 'bg-[rgba(240,82,82,0.12)]',
    border: 'border-[rgba(240,82,82,0.3)]',
  },
};

export function RiskBadge({ level, className }: RiskBadgeProps) {
  const style = styles[level] ?? {
    dot: 'bg-[var(--text-muted)]',
    text: 'text-[var(--text-secondary)]',
    bg: 'bg-[var(--bg-surface-2)]',
    border: 'border-[var(--border-dim)]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold leading-none',
        style.bg,
        style.border,
        style.text,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} aria-hidden="true" />
      {level}
    </span>
  );
}
