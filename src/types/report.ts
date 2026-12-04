import type { ClinicalRiskLevel } from './patient';
import type { RhythmPattern } from './ecg';

export interface ClinicalReport {
  id: string;
  reportNumber: string;
  patientId: string;
  patientName: string;
  patientMrn: string;
  patientAge: number;
  patientSex: string;
  recordingId: string;
  analysisId: string;
  createdAt: string;
  updatedAt: string;
  status: 'Finalized (Demo)' | 'Draft Review';
  predictedClass: RhythmPattern;
  riskLevel: ClinicalRiskLevel;
  confidenceScore: number;
  ecgSummary: {
    heartRateBpm: number;
    durationSec: number;
    sampleRateHz: number;
    prMs: number;
    qrsMs: number;
    qtcMs: number;
    keyFindings: string[];
  };
  physicianAnnotation: string;
  signedBy: string;
  isSimulated: true;
}
