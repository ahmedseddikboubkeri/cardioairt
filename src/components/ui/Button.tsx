import * as React from 'react';
import { cn } from '@/utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'muted';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-[var(--color-primary)] text-[var(--text-inverse)] hover:bg-[var(--color-primary-dim)] btn-glow shadow-sm disabled:opacity-50',
      secondary:
        'bg-[var(--bg-surface-2)] text-[var(--text-main)] hover:bg-[var(--bg-surface-3)] border border-[var(--border-subtle)]',
      outline:
        'border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] hover:bg-[var(--bg-surface-2)] hover:border-[var(--color-primary)]',
      ghost:
        'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-main)]',
      danger:
        'bg-[var(--color-abnormal)] text-white hover:opacity-90 shadow-sm',
      muted:
        'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-main)] border border-[var(--border-dim)]',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'h-8 px-3 text-xs rounded-lg',
      md: 'h-10 px-4 text-sm rounded-lg',
      lg: 'h-11 px-5 text-sm rounded-xl',
      icon: 'h-9 w-9 rounded-lg p-0',
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg-app)] disabled:pointer-events-none cursor-pointer',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
