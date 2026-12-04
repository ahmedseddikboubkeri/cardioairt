import { Link } from 'react-router-dom';
import { ArrowRight, HeartPulse } from 'lucide-react';

const SECTION_LINKS = [
  { label: 'About', href: '#medical-purpose' },
  { label: 'Technology', href: '#technology' },
];

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary-on-dark)]';

export function LandingNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--color-navy-line)] bg-[var(--color-navy)] text-[var(--text-inverse)]">
      <nav aria-label="Landing" className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" className={`flex items-center gap-2.5 rounded-sm ${FOCUS_RING}`}>
          <HeartPulse aria-hidden="true" className="h-5 w-5 text-[var(--color-primary-on-dark)]" />
          <span className="text-sm font-semibold">CardioAI</span>
        </Link>

        <ul className="hidden items-center gap-7 md:flex">
          <li>
            <Link
              to="/"
              className={`rounded-sm text-sm text-[var(--color-text-on-dark-muted)] transition-colors duration-200 hover:text-[var(--text-inverse)] motion-reduce:transition-none ${FOCUS_RING}`}
            >
              Home
            </Link>
          </li>
          {SECTION_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className={`rounded-sm text-sm text-[var(--color-text-on-dark-muted)] transition-colors duration-200 hover:text-[var(--text-inverse)] motion-reduce:transition-none ${FOCUS_RING}`}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <Link
          to="/app"
          className={`inline-flex items-center gap-2 rounded-md bg-[var(--color-primary-on-dark)] px-3.5 py-2 text-sm font-semibold text-[var(--color-navy)] transition duration-200 hover:brightness-110 motion-reduce:transition-none ${FOCUS_RING}`}
        >
          Get Started
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </nav>
    </header>
  );
}
