import { Shield } from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

export function MedicalPurposeSection() {
  return (
    <section
      id="medical-purpose"
      aria-labelledby="medical-purpose-heading"
      className="scroll-mt-16 bg-[var(--bg-app)] py-20"
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
        <Reveal>
          <p className="font-mono-clinical text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">
            Medical purpose
          </p>
          <h2
            id="medical-purpose-heading"
            className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--text-main)]"
          >
            Built to support clinical review
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)]">
            CardioAI is designed to help healthcare professionals interpret ECG signals and identify potentially
            abnormal patterns, such as absent P waves or irregular R-R intervals. A flagged pattern is a prompt for
            review, not a conclusion.
          </p>
        </Reveal>

        <Reveal delayMs={150}>
          <aside
            aria-labelledby="safety-heading"
            className="self-start rounded-lg border border-[var(--color-primary-glow)] bg-[var(--color-primary-subtle)] p-6"
          >
            <div className="flex gap-3">
              <Shield aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-primary)]" />
              <div>
                <h3 id="safety-heading" className="text-sm font-semibold text-[var(--text-main)]">
                  Research prototype
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  CardioAI shows simulated outputs on synthetic data. It does not run a trained clinical model and must
                  not be used for diagnosis, treatment, or patient care. Interpret real ECGs with a qualified clinician.
                </p>
              </div>
            </div>
          </aside>
        </Reveal>
      </div>
    </section>
  );
}
