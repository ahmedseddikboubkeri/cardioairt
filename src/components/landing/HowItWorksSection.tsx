import { Upload, BrainCircuit, ClipboardCheck } from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

const STEPS = [
  {
    icon: Upload,
    title: 'Upload ECG',
    body: 'Load a single-lead recording as CSV, TXT, or JSON. The file is parsed in the browser.',
  },
  {
    icon: BrainCircuit,
    title: 'AI Interpretation',
    body: 'A rhythm classifier labels the segment with class probabilities. In this prototype the output is simulated.',
  },
  {
    icon: ClipboardCheck,
    title: 'Clinical Insights',
    body: 'Review flagged episodes on the waveform, next to the patient\u2019s recording history.',
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-16 bg-[var(--bg-app)] py-20"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <p className="font-mono-clinical text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)]">
            How it works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--text-main)]"
          >
            From recording to review in three steps
          </h2>
        </Reveal>

        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map((step, index) => (
            <li key={step.title} className="border-t border-[var(--border-subtle)] pt-6">
              <Reveal delayMs={index * 120}>
                <span className="font-mono-clinical text-xs font-semibold text-[var(--color-primary)]">
                  {`0${index + 1}`}
                </span>
                <step.icon aria-hidden="true" className="mt-5 h-6 w-6 text-[var(--color-primary)]" />
                <h3 className="mt-3 text-lg font-semibold text-[var(--text-main)]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{step.body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
