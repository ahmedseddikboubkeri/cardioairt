import { EcgTraceFigure } from '@/components/landing/EcgTraceFigure';
import { Reveal } from '@/components/landing/Reveal';

export function TechnologySection() {
  return (
    <section
      id="technology"
      aria-labelledby="technology-heading"
      className="scroll-mt-16 border-y border-[var(--border-dim)] bg-[var(--bg-surface)] py-20"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
        <Reveal>
          <p className="font-mono-clinical text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">
            Technology
          </p>
          <h2
            id="technology-heading"
            className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--text-main)]"
          >
            Deep learning read against the waveform
          </h2>
          <p className="mt-4 max-w-prose text-base leading-relaxed text-[var(--text-secondary)]">
            Rhythm models learn from the shape of each beat and the spacing between beats: P-wave presence, QRS
            width, and R-R regularity. This interface demonstrates that workflow on single-lead recordings, with
            simulated classifier outputs.
          </p>
        </Reveal>

        <Reveal delayMs={150}>
          <figure className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-5">
            <EcgTraceFigure />
            <figcaption className="mt-4 text-xs text-[var(--text-muted)]">
              Illustrative synthetic traces. Not patient data.
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
