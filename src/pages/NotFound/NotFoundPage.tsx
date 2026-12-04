import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, SearchX } from 'lucide-react';

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]';

export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-app)] px-5 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[var(--color-primary-glow)] bg-[var(--color-primary-subtle)]">
        <SearchX aria-hidden="true" className="h-7 w-7 text-[var(--color-primary)]" />
      </div>

      <p className="mt-6 font-mono-clinical text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-primary)]">
        Error 404
      </p>
      <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--text-main)]">
        This page could not be found
      </h1>
      <p className="mt-3 max-w-md text-pretty text-sm leading-relaxed text-[var(--text-secondary)]">
        The address <span className="font-mono-clinical text-[var(--text-muted)]">{pathname}</span> does not exist in
        this workspace. Check the link, or return to the welcome page.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className={`inline-flex items-center gap-2 rounded-md bg-[var(--color-primary)] px-5 py-3 text-sm font-semibold text-white transition duration-200 hover:bg-[var(--color-primary-dim)] active:scale-[0.99] motion-reduce:transition-none ${FOCUS_RING}`}
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Return Home
        </Link>
        <Link
          to="/app"
          className={`inline-flex items-center rounded-md border border-[var(--border-subtle)] px-5 py-3 text-sm font-semibold text-[var(--text-main)] transition duration-200 hover:bg-[var(--bg-surface-2)] motion-reduce:transition-none ${FOCUS_RING}`}
        >
          Go to Dashboard
        </Link>
      </div>
    </main>
  );
}
