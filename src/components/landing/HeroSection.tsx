import * as React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EcgBackdrop } from '@/components/landing/EcgBackdrop';
import { Reveal } from '@/components/landing/Reveal';
import { detectWebGL } from '@/utils/detectWebGL';

const HeroHeart = React.lazy(() =>
  import('@/components/landing/HeroHeart').then((module) => ({ default: module.HeroHeart }))
);

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary-on-dark)]';

interface AnnotationProps {
  label: string;
  className: string;
  hiddenOnMobile?: boolean;
}

function Annotation({ label, className, hiddenOnMobile = false }: AnnotationProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute items-center gap-2 ${hiddenOnMobile ? 'hidden sm:flex' : 'flex'} ${className}`}
    >
      <span className="h-px w-8 bg-[var(--color-primary-on-dark)]" />
      <span className="font-mono-clinical text-[11px] uppercase tracking-[0.16em] text-[var(--color-primary-on-dark)]">
        {label}
      </span>
    </div>
  );
}

function HeartStatus({ message }: { message: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <p className="text-xs text-[var(--color-text-on-dark-muted)]">{message}</p>
    </div>
  );
}

export function HeroSection() {
  const [webglSupported] = React.useState(detectWebGL);

  return (
    <section className="relative isolate overflow-hidden bg-[var(--color-navy)] text-[var(--text-inverse)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(var(--color-navy-line) 1px, transparent 1px), linear-gradient(90deg, var(--color-navy-line) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 lg:min-h-[calc(100svh-3.5rem)] lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:py-20">
        <div className="flex flex-col items-start gap-6">
          <Reveal>
            <p className="font-mono-clinical text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-primary-on-dark)]">
              Cardiovascular intelligence
            </p>
          </Reveal>
          <Reveal delayMs={80}>
            <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Understand the Heart. Detect the Unseen.
            </h1>
          </Reveal>
          <Reveal delayMs={160}>
            <p className="max-w-lg text-pretty text-base leading-relaxed text-[var(--color-text-on-dark-muted)]">
              AI-powered ECG interpretation designed to support early detection of cardiac abnormalities.
            </p>
          </Reveal>
          <Reveal delayMs={240}>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/app/analyze"
                className={`inline-flex items-center gap-2 rounded-md bg-[var(--color-primary-on-dark)] px-5 py-3 text-sm font-semibold text-[var(--color-navy)] transition duration-200 hover:brightness-110 active:scale-[0.99] motion-reduce:transition-none ${FOCUS_RING}`}
              >
                Start ECG Analysis
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <a
                href="#technology"
                className={`inline-flex items-center rounded-md border border-[var(--color-navy-line)] px-5 py-3 text-sm font-semibold text-[var(--text-inverse)] transition duration-200 hover:bg-[var(--color-navy-line)] motion-reduce:transition-none ${FOCUS_RING}`}
              >
                Explore Technology
              </a>
            </div>
          </Reveal>
          <p className="text-xs text-[var(--color-text-on-dark-muted)]">
            Research prototype. Outputs are simulated and not for clinical use.
          </p>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[520px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(99, 207, 196, 0.22) 0%, transparent 62%)' }}
          />
          <EcgBackdrop className="pointer-events-none absolute inset-x-0 top-1/2 w-full -translate-y-1/2 opacity-50" beats={6} />
          <div className="absolute inset-0">
            {webglSupported ? (
              <React.Suspense fallback={<HeartStatus message="Loading anatomical model" />}>
                <HeroHeart />
              </React.Suspense>
            ) : (
              <HeartStatus message="3D view needs WebGL. Showing the ECG trace instead." />
            )}
          </div>
          <Annotation label="ECG Signal" className="right-0 top-[12%]" />
          <Annotation label="Cardiac Rhythm" className="left-0 top-[48%]" hiddenOnMobile />
          <Annotation label="AI Analysis" className="bottom-[12%] right-[4%]" />
        </div>
      </div>
    </section>
  );
}
