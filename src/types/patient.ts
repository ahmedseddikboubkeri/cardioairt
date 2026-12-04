export type ClinicalRiskLevel = 'normal' | 'warning' | 'abnormal';

export type BiologicalSex = 'Female' | 'Male' | 'Other';

export interface PatientVitals {
  heartRateBpm: number;
  bloodPressure: string;
  spo2Percent: number;
  respiratoryRate: number;
  temperatureC: number;
  recordedAt: string;
}

export interface MedicalHistoryEntry {
  id: string;
  date: string;
  condition: string;
  notes: string;
  status: 'Active' | 'Managed' | 'Resolved';
}

export interface Patient {
  id: string;
  mrn: string;
  fullName: string;
  age: number;
  sex: BiologicalSex;
  dateOfBirth: string;
  department: string;
  attendingPhysician: string;
  primaryDiagnosis: string;
  riskLevel: ClinicalRiskLevel;
  allergies: string[];
  medications: string[];
  lastRecordingDate: string;
  totalRecordings: number;
  vitals: PatientVitals;
  medicalHistory: MedicalHistoryEntry[];
  heartRateHistory: { date: string; bpm: number; restingBpm: number }[];
  isSynthetic: true;
}

export interface NewPatientInput {
  fullName: string;
  age: number;
  sex: BiologicalSex;
  dateOfBirth: string;
  department: string;
  attendingPhysician: string;
  primaryDiagnosis: string;
  riskLevel: ClinicalRiskLevel;
  allergies: string[];
}
