import { buildEcgPath } from '@/components/landing/ecgPath';

const WIDTH = 560;
const ROW_HEIGHT = 84;
const AMPLITUDE = 26;
const LEADS = [
  { name: 'II', beats: 5 },
  { name: 'V1', beats: 7 },
  { name: 'V5', beats: 4 },
] as const;

export function EcgTraceFigure() {
  const height = LEADS.length * ROW_HEIGHT;

  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-label="Three illustrative ECG lead traces" className="h-auto w-full">
      <defs>
        <pattern id="ecg-figure-grid" width="14" height="14" patternUnits="userSpaceOnUse">
          <path d="M 14 0 L 0 0 0 14" fill="none" strokeWidth={1} className="stroke-[var(--ecg-grid-minor)]" />
        </pattern>
      </defs>
      <rect width={WIDTH} height={height} fill="url(#ecg-figure-grid)" />
      {LEADS.map((lead, row) => {
        const baseline = row * ROW_HEIGHT + ROW_HEIGHT / 2 + 6;
        return (
          <g key={lead.name}>
            <text x={8} y={baseline - AMPLITUDE - 8} fontSize={11} className="font-mono-clinical fill-[var(--text-muted)]">
              {`Lead ${lead.name}`}
            </text>
            <path
              d={buildEcgPath({ beats: lead.beats, width: WIDTH, baseline, amplitude: AMPLITUDE })}
              fill="none"
              strokeWidth={1.6}
              strokeLinejoin="round"
              className="stroke-[var(--color-primary)]"
            />
          </g>
        );
      })}
    </svg>
  );
}
