import { SEED_PATIENTS } from '@/data/patients';
import type { NewPatientInput, Patient } from '@/types';

const STORAGE_KEY = 'cardioai_patients_v1';

function readStoredPatients(): Patient[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_PATIENTS;
    const parsed = JSON.parse(raw) as Patient[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_PATIENTS;
  } catch {
    return SEED_PATIENTS;
  }
}

function savePatients(patients: Patient[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(patients));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export const patientService = {
  getAll(): Patient[] {
    return readStoredPatients();
  },

  getById(id: string): Patient | undefined {
    return readStoredPatients().find((p) => p.id === id);
  },

  create(input: NewPatientInput): Patient {
    const current = readStoredPatients();
    const nextNum = 1001 + current.length;
    const randomMrn = Math.floor(1000 + Math.random() * 8999);
    const nowIso = new Date().toISOString();

    const newPatient: Patient = {
      id: `PAT-${nextNum}`,
      mrn: `MRN-DEMO-${randomMrn}`,
      fullName: input.fullName.trim(),
      age: input.age,
      sex: input.sex,
      dateOfBirth: input.dateOfBirth,
      department: input.department.trim() || 'Cardiology Telemetry',
      attendingPhysician: input.attendingPhysician.trim() || 'Dr. Marcus Hale',
      primaryDiagnosis: input.primaryDiagnosis.trim() || 'Pending Evaluation',
      riskLevel: input.riskLevel,
      allergies: input.allergies.length > 0 ? input.allergies : ['None Known'],
      medications: ['Initial Telemetry Observation'],
      lastRecordingDate: nowIso,
      totalRecordings: 0,
      vitals: {
        heartRateBpm: input.riskLevel === 'abnormal' ? 124 : input.riskLevel === 'warning' ? 96 : 72,
        bloodPressure: '122/78',
        spo2Percent: input.riskLevel === 'abnormal' ? 93 : 98,
        respiratoryRate: 16,
        temperatureC: 36.7,
        recordedAt: nowIso,
      },
      medicalHistory: [
        {
          id: `MH-${Date.now()}`,
          date: nowIso.slice(0, 10),
          condition: input.primaryDiagnosis.trim() || 'Baseline Admission',
          notes: 'Added locally in CardioAI frontend demo.',
          status: 'Active',
        },
      ],
      heartRateHistory: [
        { date: 'Day 1', bpm: 72, restingBpm: 66 },
        { date: 'Day 2', bpm: 75, restingBpm: 68 },
        { date: 'Day 3', bpm: 74, restingBpm: 67 },
        { date: 'Today', bpm: input.riskLevel === 'abnormal' ? 124 : 76, restingBpm: 68 },
      ],
      isSynthetic: true,
    };

    const updated = [newPatient, ...current];
    savePatients(updated);
    return newPatient;
  },

  reset(): Patient[] {
    savePatients(SEED_PATIENTS);
    return SEED_PATIENTS;
  },
};
