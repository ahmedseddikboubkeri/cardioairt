import { SEED_ANALYSES } from '@/data/analyses';
import type {
  ClassProbability,
  ClinicalRiskLevel,
  ECGAnalysisResult,
  ECGRecording,
  RhythmPattern,
} from '@/types';

const STORAGE_KEY = 'cardioai_analyses_v1';

function readStoredAnalyses(): ECGAnalysisResult[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_ANALYSES;
    const parsed = JSON.parse(raw) as ECGAnalysisResult[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_ANALYSES;
  } catch {
    return SEED_ANALYSES;
  }
}

function saveAnalyses(analyses: ECGAnalysisResult[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(analyses));
  } catch {
    // Ignore storage quota errors
  }
}

const ALL_CLASSES: { label: RhythmPattern; color: string }[] = [
  { label: 'Normal Sinus Rhythm', color: '#16A34A' },
  { label: 'Sinus Tachycardia', color: '#06B6D4' },
  { label: 'Atrial Fibrillation', color: '#F59E0B' },
  { label: 'Premature Ventricular Contraction (PVC)', color: '#2563EB' },
  { label: 'ST-Segment Elevation', color: '#DC2626' },
  { label: 'Ventricular Tachycardia', color: '#991B1B' },
];

function riskForPattern(pattern: RhythmPattern): ClinicalRiskLevel {
  if (pattern === 'Normal Sinus Rhythm') return 'normal';
  if (pattern === 'Ventricular Tachycardia' || pattern === 'ST-Segment Elevation') return 'abnormal';
  return 'warning';
}

export const analysisService = {
  getAll(): ECGAnalysisResult[] {
    return readStoredAnalyses();
  },

  getByRecordingId(recordingId: string): ECGAnalysisResult | undefined {
    return readStoredAnalyses().find((a) => a.recordingId === recordingId);
  },

  /**
   * Simulates a Deep Learning ECG analysis pipeline strictly on the frontend.
   * Never executes real medical inference.
   */
  async simulateAnalysis(recording: ECGRecording): Promise<ECGAnalysisResult> {
    await new Promise((resolve) => setTimeout(resolve, 1400));

    const predictedClass = recording.rhythmPattern;
    const confidenceScore = Number((90.5 + (recording.heartRateBpm % 8) + 0.4).toFixed(1));
    const remaining = Number((100 - confidenceScore).toFixed(1));

    const otherClasses = ALL_CLASSES.filter((c) => c.label !== predictedClass);
    const weights = [0.44, 0.25, 0.16, 0.1, 0.05];

    const probabilities: ClassProbability[] = [
      {
        label: predictedClass,
        probability: confidenceScore,
        color: ALL_CLASSES.find((c) => c.label === predictedClass)?.color ?? '#2563EB',
      },
      ...otherClasses.map((cls, i) => ({
        label: cls.label,
        probability: Number((remaining * (weights[i] ?? 0.05)).toFixed(1)),
        color: cls.color,
      })),
    ];

    const rrMs = Math.round(60000 / Math.max(40, recording.heartRateBpm));
    const riskLevel = riskForPattern(predictedClass);

    const result: ECGAnalysisResult = {
      id: `ANA-${Date.now().toString().slice(-5)}`,
      recordingId: recording.id,
      patientId: recording.patientId,
      patientName: recording.patientName,
      patientMrn: recording.patientMrn,
      analyzedAt: new Date().toISOString(),
      predictedClass,
      riskLevel,
      confidenceScore,
      probabilities,
      intervals: {
        prMs: predictedClass === 'Atrial Fibrillation' || predictedClass === 'Ventricular Tachycardia' ? 0 : 158,
        qrsMs:
          predictedClass === 'Ventricular Tachycardia'
            ? 156
            : predictedClass === 'Premature Ventricular Contraction (PVC)'
              ? 118
              : 88,
        qtMs: 382,
        qtcMs: riskLevel === 'abnormal' ? 472 : 422,
        rrMs,
      },
      detectedEpisodes:
        recording.episodes.length > 0
          ? recording.episodes
          : [
              {
                id: `EP-SIM-${Date.now()}`,
                startTimeSec: 1.5,
                endTimeSec: Math.min(recording.durationSec - 0.5, 4.8),
                label: `${predictedClass} Segment`,
                severity: riskLevel,
                description: `Simulated segment annotation generated for ${predictedClass}.`,
              },
            ],
      modelInfo: {
        architecture: 'CardioNet-1D ResNet + Attention (Illustrative Placeholder)',
        version: 'v2.4-demo',
        trainingDatasetNote: 'Simulated frontend prototype output — no live inference executed',
        executionMode: 'FRONTEND DEMO SIMULATION',
      },
      summaryNote: `DEMO / SIMULATED: Frontend simulation classified this ${recording.durationSec}s strip (${recording.heartRateBpm} bpm) as ${predictedClass} with ${confidenceScore}% illustrative confidence.`,
      isSimulated: true,
    };

    const current = readStoredAnalyses().filter((a) => a.recordingId !== recording.id);
    saveAnalyses([result, ...current]);
    return result;
  },

  reset(): ECGAnalysisResult[] {
    saveAnalyses(SEED_ANALYSES);
    return SEED_ANALYSES;
  },
};
