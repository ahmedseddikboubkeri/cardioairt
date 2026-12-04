/** One cardiac cycle as [phase, level] pairs: phase runs 0 to 1 across a beat, level is amplitude with positive meaning up. */
const CYCLE: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0.12, 0],
  [0.16, 0.12],
  [0.2, 0],
  [0.34, 0],
  [0.37, -0.14],
  [0.4, 0.95],
  [0.44, -0.3],
  [0.47, 0],
  [0.6, 0],
  [0.7, 0.22],
  [0.8, 0],
  [1, 0],
];

interface EcgPathOptions {
  beats: number;
  width: number;
  baseline: number;
  amplitude: number;
}

export function buildEcgPath({ beats, width, baseline, amplitude }: EcgPathOptions): string {
  const commands: string[] = [];
  for (let beat = 0; beat < beats; beat++) {
    for (const [phase, level] of CYCLE) {
      // The start of each beat is the end of the previous one.
      if (beat > 0 && phase === 0) continue;
      const x = ((beat + phase) / beats) * width;
      const y = baseline - level * amplitude;
      commands.push(`${commands.length === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
    }
  }
  return commands.join(' ');
}
