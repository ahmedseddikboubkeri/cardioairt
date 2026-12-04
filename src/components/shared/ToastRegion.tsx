import { X, CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useAppStore } from '@/store/useAppStore';

const iconMap = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
};

const colorMap = {
  success: 'border-[rgba(34,211,165,0.3)] text-[var(--color-normal)]',
  warning: 'border-[rgba(233,162,59,0.3)] text-[var(--color-warning)]',
  error: 'border-[rgba(240,82,82,0.3)] text-[var(--color-abnormal)]',
  info: 'border-[rgba(96,165,250,0.3)] text-[var(--color-advisory)]',
};

export function ToastRegion() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="no-print pointer-events-none fixed right-4 bottom-4 z-[9999] flex flex-col gap-2"
    >
      {toasts.map((toast) => {
        const Icon = iconMap[toast.variant];
        const color = colorMap[toast.variant];
        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex w-80 items-start gap-3 rounded-xl border bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-elevated)] animate-fade-in-up',
              color
            )}
            role="status"
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[var(--text-main)]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="shrink-0 rounded-md p-0.5 text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
