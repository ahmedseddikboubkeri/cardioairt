export type ECGLead =
  | 'I'
  | 'II'
  | 'III'
  | 'aVR'
  | 'aVL'
  | 'aVF'
  | 'V1'
  | 'V2'
  | 'V3'
  | 'V4'
  | 'V5'
  | 'V6';

export type RhythmPattern =
  | 'Normal Sinus Rhythm'
  | 'Sinus Tachycardia'
  | 'Atrial Fibrillation'
  | 'Premature Ventricular Contraction (PVC)'
  | 'Ventricular Tachycardia'
  | 'ST-Segment Elevation';

export type RecordingStatus = 'Analyzed' | 'Pending Review' | 'Flagged' | 'Archived';

export interface ECGEpisodeMarker {
  id: string;
  startTimeSec: number;
  endTimeSec: number;
  label: string;
  severity: 'normal' | 'warning' | 'abnormal';
  description: string;
}

export interface ECGAnnotation {
  id: string;
  timeSec: number;
  amplitudeMv: number;
  lead: ECGLead;
  label: string;
  note: string;
  author: string;
  createdAt: string;
}

export interface ECGSignalData {
  sampleRateHz: number;
  durationSec: number;
  leads: Record<ECGLead, number[]>;
  rPeakIndices: number[];
}

export interface ECGRecording {
  id: string;
  patientId: string;
  patientName: string;
  patientMrn: string;
  recordedAt: string;
  durationSec: number;
  sampleRateHz: number;
  heartRateBpm: number;
  rhythmPattern: RhythmPattern;
  availableLeads: ECGLead[];
  primaryLead: ECGLead;
  deviceName: string;
  status: RecordingStatus;
  sourceType: 'Preset Demo' | 'CSV Upload' | 'TXT Upload' | 'JSON Upload';
  fileName?: string;
  episodes: ECGEpisodeMarker[];
  annotations: ECGAnnotation[];
  customLeadSamples?: Partial<Record<ECGLead, number[]>>;
  isSynthetic: true;
}
