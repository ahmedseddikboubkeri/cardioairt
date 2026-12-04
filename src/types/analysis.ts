import type { ClinicalRiskLevel } from './patient';
import type { ECGEpisodeMarker, RhythmPattern } from './ecg';

export interface ClassProbability {
  label: RhythmPattern;
  probability: number; // 0 to 100
  color: string;
}

export interface ECGAnalysisResult {
  id: string;
  recordingId: string;
  patientId: string;
  patientName: string;
  patientMrn: string;
  analyzedAt: string;
  predictedClass: RhythmPattern;
  riskLevel: ClinicalRiskLevel;
  confidenceScore: number; // 0 to 100
  probabilities: ClassProbability[];
  intervals: {
    prMs: number;
    qrsMs: number;
    qtMs: number;
    qtcMs: number;
    rrMs: number;
  };
  detectedEpisodes: ECGEpisodeMarker[];
  modelInfo: {
    architecture: string;
    version: string;
    trainingDatasetNote: string;
    executionMode: 'FRONTEND DEMO SIMULATION';
  };
  summaryNote: string;
  isSimulated: true;
}

export interface ConfusionMatrixCell {
  actual: string;
  predicted: string;
  count: number;
}
