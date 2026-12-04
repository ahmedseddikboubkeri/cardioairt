import { Link } from 'react-router-dom';

const FOOTER_LINKS = [
  { label: 'Dashboard', to: '/app' },
  { label: 'ECG Analysis', to: '/app/analyze' },
  { label: 'Patients', to: '/app/patients' },
];

export function LandingFooter() {
  return (
    <footer className="border-t border-[var(--border-dim)] bg-[var(--bg-surface)] py-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p className="text-xs text-[var(--text-secondary)]">CardioAI · Frontend research prototype · Synthetic data only</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-5 text-xs">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text-main)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
