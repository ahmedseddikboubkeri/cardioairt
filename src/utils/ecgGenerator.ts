import type { ECGLead, ECGSignalData, RhythmPattern } from '@/types';

/**
 * Deterministic PRNG (Mulberry32) so synthetic waveforms remain reproducible
 * across renders, screenshots, and QA checks.
 */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const LEAD_GAIN_FACTORS: Record<ECGLead, number> = {
  I: 0.78,
  II: 1.0,
  III: 0.55,
  aVR: -0.82,
  aVL: 0.42,
  aVF: 0.72,
  V1: -0.58,
  V2: 0.45,
  V3: 0.85,
  V4: 1.12,
  V5: 1.05,
  V6: 0.9,
};

function gaussian(phase: number, amplitude: number, mu: number, sigma: number): number {
  const diff = phase - mu;
  return amplitude * Math.exp(-(diff * diff) / (2 * sigma * sigma));
}

function evaluateBeatMorphology(
  phase: number,
  rhythm: RhythmPattern,
  isPvcBeat: boolean,
  lead: ECGLead,
  beatRand: number
): number {
  const leadScale = LEAD_GAIN_FACTORS[lead];

  if (rhythm === 'Ventricular Tachycardia' || isPvcBeat) {
    // Wide, bizarre QRS without preceding P wave
    const wideQ = gaussian(phase, -0.25, 0.24, 0.022);
    const wideR = gaussian(phase, 1.35, 0.34, 0.034);
    const wideS = gaussian(phase, -0.55, 0.46, 0.032);
    const discordantT = gaussian(phase, -0.32, 0.64, 0.055);
    return (wideQ + wideR + wideS + discordantT) * leadScale;
  }

  // Standard P-QRS-T morphology
  const pWave =
    rhythm === 'Atrial Fibrillation'
      ? Math.sin(phase * 48 + beatRand * 6.28) * 0.045 + Math.sin(phase * 79) * 0.025
      : gaussian(phase, 0.13, 0.16, 0.028);

  const qWave = gaussian(phase, -0.11, 0.275, 0.008);
  const rWave = gaussian(phase, 1.18, 0.305, 0.011);
  const sWave = gaussian(phase, -0.28, 0.335, 0.011);

  // ST-segment elevation creates an elevated J-point plateau bridging S to T
  const stElevation =
    rhythm === 'ST-Segment Elevation' ? gaussian(phase, 0.34, 0.415, 0.055) : 0;

  const tWaveAmp = rhythm === 'ST-Segment Elevation' ? 0.42 : 0.28;
  const tWave = gaussian(phase, tWaveAmp, 0.53, 0.048);

  // V1 shows a smaller R and deeper S wave clinically
  if (lead === 'V1') {
    const v1Signal = pWave * 0.6 + qWave * 0.2 - rWave * 0.52 + sWave * 1.4 + tWave * -0.4 + stElevation * 0.5;
    return v1Signal;
  }

  return (pWave + qWave + rWave + sWave + stElevation + tWave) * leadScale;
}

export interface GenerateECGOptions {
  rhythm: RhythmPattern;
  heartRateBpm: number;
  durationSec?: number;
  sampleRateHz?: number;
  seedKey?: string;
  customPrimaryLeadSamples?: number[];
  primaryLead?: ECGLead;
}

const ALL_LEADS: ECGLead[] = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];

/**
 * Generates clinically coherent multi-lead synthetic ECG signals (in mV).
 * Strictly for frontend visualization and demonstration — never real patient data.
 */
export function generateSyntheticECG({
  rhythm,
  heartRateBpm,
  durationSec = 10,
  sampleRateHz = 250,
  seedKey = 'cardioai-default',
  customPrimaryLeadSamples,
  primaryLead = 'II',
}: GenerateECGOptions): ECGSignalData {
  const totalSamples = Math.max(250, Math.round(durationSec * sampleRateHz));
  const rand = createSeededRandom(hashString(`${seedKey}-${rhythm}-${heartRateBpm}`));

  const effectiveBpm =
    rhythm === 'Sinus Tachycardia'
      ? Math.max(heartRateBpm, 112)
      : rhythm === 'Ventricular Tachycardia'
        ? Math.max(heartRateBpm, 168)
        : heartRateBpm;

  const basePeriodSec = 60 / Math.max(35, Math.min(220, effectiveBpm));

  // Pre-generate beat intervals (startTimeSec, durationSec, isPvc, beatRand)
  interface BeatSpec {
    startSec: number;
    durationSec: number;
    isPvc: boolean;
    beatRand: number;
  }
  const beats: BeatSpec[] = [];
  let cursorSec = 0;
  let beatIndex = 0;

  while (cursorSec < durationSec + 1.5) {
    let jitter = (rand() - 0.5) * 0.05;
    if (rhythm === 'Atrial Fibrillation') {
      // Irregularly irregular R-R spacing
      jitter = (rand() - 0.45) * 0.36 * basePeriodSec;
    }

    const isPvc =
      rhythm === 'Premature Ventricular Contraction (PVC)' && beatIndex > 0 && beatIndex % 4 === 3;

    const beatDuration = Math.max(
      0.28,
      isPvc ? basePeriodSec * 0.78 : basePeriodSec + jitter
    );

    beats.push({
      startSec: cursorSec,
      durationSec: beatDuration,
      isPvc,
      beatRand: rand(),
    });

    cursorSec += beatDuration;
    beatIndex += 1;
  }

  const leads = {} as Record<ECGLead, number[]>;
  const rPeakIndices: number[] = [];

  // Record R-peak sample indices once
  for (const beat of beats) {
    const rTimeSec = beat.startSec + (beat.isPvc || rhythm === 'Ventricular Tachycardia' ? 0.34 : 0.305) * beat.durationSec;
    const idx = Math.round(rTimeSec * sampleRateHz);
    if (idx >= 0 && idx < totalSamples) {
      rPeakIndices.push(idx);
    }
  }

  for (const lead of ALL_LEADS) {
    // If the user uploaded a custom single-lead waveform, use it for primaryLead and derive scaled variants
    if (customPrimaryLeadSamples && customPrimaryLeadSamples.length > 10) {
      const ratio = lead === primaryLead ? 1 : LEAD_GAIN_FACTORS[lead] / (LEAD_GAIN_FACTORS[primaryLead] || 1);
      const arr = new Array<number>(totalSamples);
      for (let i = 0; i < totalSamples; i++) {
        const srcIdx = Math.min(customPrimaryLeadSamples.length - 1, i);
        arr[i] = Number(((customPrimaryLeadSamples[srcIdx] ?? 0) * ratio).toFixed(4));
      }
      leads[lead] = arr;
      continue;
    }

    const samples = new Array<number>(totalSamples);
    let bIdx = 0;

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRateHz;
      while (bIdx < beats.length - 1 && t >= beats[bIdx + 1]!.startSec) {
        bIdx++;
      }
      const beat = beats[bIdx]!;
      const phase = Math.min(0.9999, Math.max(0, (t - beat.startSec) / beat.durationSec));
      const morphology = evaluateBeatMorphology(phase, rhythm, beat.isPvc, lead, beat.beatRand);

      // Mild respiratory baseline wander + deterministic sensor noise
      const wander = Math.sin(2 * Math.PI * 0.22 * t) * 0.035;
      const noise = (rand() - 0.5) * 0.024;
      samples[i] = Number((morphology + wander + noise).toFixed(4));
    }

    leads[lead] = samples;
  }

  return {
    sampleRateHz,
    durationSec,
    leads,
    rPeakIndices,
  };
}
