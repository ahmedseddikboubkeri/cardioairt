import { SEED_RECORDINGS } from '@/data/recordings';
import type { ECGAnnotation, ECGRecording, RhythmPattern } from '@/types';

const STORAGE_KEY = 'cardioai_recordings_v1';

function readStoredRecordings(): ECGRecording[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_RECORDINGS;
    const parsed = JSON.parse(raw) as ECGRecording[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_RECORDINGS;
  } catch {
    return SEED_RECORDINGS;
  }
}

function saveRecordings(recordings: ECGRecording[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recordings));
  } catch {
    // Ignore storage quota errors
  }
}

export const recordingService = {
  getAll(): ECGRecording[] {
    return readStoredRecordings();
  },

  getById(id: string): ECGRecording | undefined {
    return readStoredRecordings().find((r) => r.id === id);
  },

  getByPatientId(patientId: string): ECGRecording[] {
    return readStoredRecordings().filter((r) => r.patientId === patientId);
  },

  addUploadedRecording(params: {
    patientId: string;
    patientName: string;
    patientMrn: string;
    fileName: string;
    sourceType: 'CSV Upload' | 'TXT Upload' | 'JSON Upload';
    sampleRateHz: number;
    durationSec: number;
    samples: number[];
    inferredRhythm?: RhythmPattern;
  }): ECGRecording {
    const current = readStoredRecordings();
    const id = `REC-${9001 + current.length}`;

    // Estimate rough heart rate from signal peaks or default demo value
    const estimatedBpm = estimateHeartRate(params.samples, params.sampleRateHz);
    const rhythmPattern: RhythmPattern =
      params.inferredRhythm ??
      (estimatedBpm > 145
        ? 'Ventricular Tachycardia'
        : estimatedBpm > 105
          ? 'Sinus Tachycardia'
          : 'Normal Sinus Rhythm');

    const newRecording: ECGRecording = {
      id,
      patientId: params.patientId,
      patientName: params.patientName,
      patientMrn: params.patientMrn,
      recordedAt: new Date().toISOString(),
      durationSec: Math.max(4, params.durationSec),
      sampleRateHz: params.sampleRateHz,
      heartRateBpm: estimatedBpm,
      rhythmPattern,
      availableLeads: ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'],
      primaryLead: 'II',
      deviceName: `Uploaded File (${params.sourceType})`,
      status: 'Pending Review',
      sourceType: params.sourceType,
      fileName: params.fileName,
      episodes: [],
      annotations: [],
      customLeadSamples: { II: params.samples },
      isSynthetic: true,
    };

    const updated = [newRecording, ...current];
    saveRecordings(updated);
    return newRecording;
  },

  addAnnotation(recordingId: string, annotation: Omit<ECGAnnotation, 'id' | 'createdAt'>): ECGRecording | undefined {
    const current = readStoredRecordings();
    const idx = current.findIndex((r) => r.id === recordingId);
    if (idx === -1) return undefined;

    const target = current[idx]!;
    const newAnn: ECGAnnotation = {
      ...annotation,
      id: `ANN-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const updatedRec: ECGRecording = {
      ...target,
      annotations: [...target.annotations, newAnn],
    };

    const updated = [...current];
    updated[idx] = updatedRec;
    saveRecordings(updated);
    return updatedRec;
  },

  updateStatus(recordingId: string, status: ECGRecording['status']): void {
    const current = readStoredRecordings();
    const updated = current.map((r) => (r.id === recordingId ? { ...r, status } : r));
    saveRecordings(updated);
  },

  reset(): ECGRecording[] {
    saveRecordings(SEED_RECORDINGS);
    return SEED_RECORDINGS;
  },
};

function estimateHeartRate(samples: number[], sampleRateHz: number): number {
  if (samples.length < sampleRateHz * 2) return 76;
  const maxVal = Math.max(...samples);
  const threshold = maxVal * 0.6;
  const minDistance = Math.round(sampleRateHz * 0.3);
  const peaks: number[] = [];

  for (let i = 1; i < samples.length - 1; i++) {
    const curr = samples[i] ?? 0;
    if (curr > threshold && curr >= (samples[i - 1] ?? 0) && curr >= (samples[i + 1] ?? 0)) {
      if (peaks.length === 0 || i - peaks[peaks.length - 1]! >= minDistance) {
        peaks.push(i);
      }
    }
  }

  if (peaks.length < 2) return 74;
  const avgSamplesPerBeat = (peaks[peaks.length - 1]! - peaks[0]!) / (peaks.length - 1);
  const bpm = Math.round((60 * sampleRateHz) / avgSamplesPerBeat);
  return Math.max(45, Math.min(195, bpm));
}
