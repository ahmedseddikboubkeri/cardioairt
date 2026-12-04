export interface ParsedECGUpload {
  samples: number[];
  sampleRateHz: number;
  durationSec: number;
  sourceType: 'CSV Upload' | 'TXT Upload' | 'JSON Upload';
}

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function parseECGFile(file: File): Promise<ParsedECGUpload> {
  if (file.size === 0) {
    throw new Error('The selected file is empty. Please upload a valid ECG signal file.');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File size exceeds the 5 MB demo upload limit.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!['csv', 'txt', 'json'].includes(ext)) {
    throw new Error('Unsupported format. Please upload a .csv, .txt, or .json ECG file.');
  }

  const rawText = await file.text();
  if (!rawText.trim()) {
    throw new Error('No readable waveform samples found in the file.');
  }

  if (ext === 'json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new Error('Invalid JSON structure. Expected an array of numbers or { samples: number[], sampleRateHz?: number }.');
    }

    let rawSamples: unknown[] = [];
    let sampleRateHz = 250;

    if (Array.isArray(parsed)) {
      rawSamples = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if (Array.isArray(obj.samples)) rawSamples = obj.samples;
      else if (Array.isArray(obj.signal)) rawSamples = obj.signal;
      else if (Array.isArray(obj.leadII)) rawSamples = obj.leadII;
      if (typeof obj.sampleRateHz === 'number' && obj.sampleRateHz >= 50 && obj.sampleRateHz <= 2000) {
        sampleRateHz = obj.sampleRateHz;
      }
    }

    const numeric = rawSamples
      .map((v) => (typeof v === 'number' ? v : Number(v)))
      .filter((v) => Number.isFinite(v));

    if (numeric.length < 25) {
      throw new Error('JSON file must contain at least 25 valid numeric ECG amplitude samples.');
    }

    const clamped = normalizeToMillivolts(numeric.slice(0, 15000));
    return {
      samples: clamped,
      sampleRateHz,
      durationSec: Number((clamped.length / sampleRateHz).toFixed(2)),
      sourceType: 'JSON Upload',
    };
  }

  // CSV or TXT parsing: accept single column or multi-column (take last numeric column or amplitude column)
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const numericSamples: number[] = [];
  for (const line of lines) {
    const tokens = line.split(/[,\t;\s]+/).filter(Boolean);
    const parsedNums = tokens.map((t) => Number(t)).filter((n) => Number.isFinite(n));
    if (parsedNums.length === 1) {
      numericSamples.push(parsedNums[0]!);
    } else if (parsedNums.length >= 2) {
      // If first column looks like time/index, take second column as voltage
      numericSamples.push(parsedNums[1]!);
    }
  }

  if (numericSamples.length < 25) {
    throw new Error(
      `Could not extract enough numeric samples from .${ext.toUpperCase()} file (found ${numericSamples.length}, need at least 25).`
    );
  }

  const normalized = normalizeToMillivolts(numericSamples.slice(0, 15000));
  const sampleRateHz = 250;
  return {
    samples: normalized,
    sampleRateHz,
    durationSec: Number((normalized.length / sampleRateHz).toFixed(2)),
    sourceType: ext === 'csv' ? 'CSV Upload' : 'TXT Upload',
  };
}

function normalizeToMillivolts(samples: number[]): number[] {
  let maxAbs = 0;
  for (const s of samples) {
    const a = Math.abs(s);
    if (a > maxAbs) maxAbs = a;
  }
  // If raw ADC counts (e.g. > 10), scale gently into clinical ±2 mV range
  if (maxAbs > 10) {
    const mean = samples.reduce((acc, v) => acc + v, 0) / samples.length;
    const centered = samples.map((v) => v - mean);
    const peak = Math.max(...centered.map((v) => Math.abs(v)), 1);
    return centered.map((v) => Number(((v / peak) * 1.25).toFixed(4)));
  }
  return samples.map((v) => Number(v.toFixed(4)));
}
