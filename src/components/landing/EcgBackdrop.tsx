import { buildEcgPath } from '@/components/landing/ecgPath';

const WIDTH = 600;
const HEIGHT = 160;

interface EcgBackdropProps {
  className?: string;
  beats?: number;
}

export function EcgBackdrop({ className, beats = 8 }: EcgBackdropProps) {
  const d = buildEcgPath({ beats, width: WIDTH, baseline: HEIGHT / 2, amplitude: 56 });

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" className={className}>
      <path
        pathLength={1}
        d={d}
        fill="none"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        className="ecg-trace stroke-[var(--color-primary-on-dark)]"
      />
    </svg>
  );
}
