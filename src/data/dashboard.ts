export interface ECGActivityPoint {
  day: string;
  recordings: number;
  normal: number;
  abnormal: number;
}

export interface PatientActivityEvent {
  id: string;
  patientId: string;
  patientName: string;
  action: string;
  department: string;
  timestamp: string;
  severity: 'normal' | 'warning' | 'abnormal';
}

export const ECG_WEEKLY_ACTIVITY: ECGActivityPoint[] = [
  { day: 'Mon', recordings: 42, normal: 31, abnormal: 11 },
  { day: 'Tue', recordings: 56, normal: 41, abnormal: 15 },
  { day: 'Wed', recordings: 49, normal: 36, abnormal: 13 },
  { day: 'Thu', recordings: 64, normal: 46, abnormal: 18 },
  { day: 'Fri', recordings: 58, normal: 42, abnormal: 16 },
  { day: 'Sat', recordings: 34, normal: 25, abnormal: 9 },
  { day: 'Sun', recordings: 39, normal: 28, abnormal: 11 },
];

export const RECENT_PATIENT_ACTIVITY: PatientActivityEvent[] = [
  {
    id: 'ACT-1',
    patientId: 'PAT-1002',
    patientName: 'Arthur Pendelton',
    action: 'Flagged wide-complex VTach pattern (Simulated)',
    department: 'Coronary Care Unit',
    timestamp: '12 min ago',
    severity: 'abnormal',
  },
  {
    id: 'ACT-2',
    patientId: 'PAT-1001',
    patientName: 'Eleanor Vance',
    action: 'Completed 12-lead AFib telemetry simulation',
    department: 'Cardiology Telemetry',
    timestamp: '45 min ago',
    severity: 'warning',
  },
  {
    id: 'ACT-3',
    patientId: 'PAT-1004',
    patientName: 'Samuel Okafor',
    action: 'ST-elevation annotation added by Dr. Rostova',
    department: 'Chest Pain Observation',
    timestamp: '1 hr ago',
    severity: 'abnormal',
  },
  {
    id: 'ACT-4',
    patientId: 'PAT-1003',
    patientName: 'Maya Lin-Kowalski',
    action: 'Baseline normal sinus report finalized (Demo)',
    department: 'Preventive Cardiology',
    timestamp: 'Yesterday',
    severity: 'normal',
  },
  {
    id: 'ACT-5',
    patientId: 'PAT-1005',
    patientName: 'Clara Morales-Vazquez',
    action: 'Holter PVC burden summary updated',
    department: 'Electrophysiology Clinic',
    timestamp: '2 days ago',
    severity: 'warning',
  },
];

export const INSIGHTS_CLASSIFICATION_STATS = [
  { className: 'Normal Sinus Rhythm', precision: 95.6, recall: 96.7, f1Score: 96.1, support: 426 },
  { className: 'Atrial Fibrillation', precision: 93.7, recall: 92.6, f1Score: 93.1, support: 257 },
  { className: 'PVC Burden', precision: 89.6, recall: 89.2, f1Score: 89.4, support: 212 },
  { className: 'ST-Segment Elevation', precision: 94.8, recall: 93.6, f1Score: 94.2, support: 156 },
  { className: 'Ventricular Tachycardia', precision: 91.3, recall: 92.2, f1Score: 91.7, support: 102 },
];

export const INSIGHTS_CONFIDENCE_DISTRIBUTION = [
  { bucket: '60–70%', count: 14 },
  { bucket: '70–80%', count: 38 },
  { bucket: '80–90%', count: 164 },
  { bucket: '90–95%', count: 392 },
  { bucket: '95–100%', count: 545 },
];

export const INSIGHTS_ACTIVITY_TREND = [
  { week: 'W1', analyses: 210, flagged: 34 },
  { week: 'W2', analyses: 248, flagged: 41 },
  { week: 'W3', analyses: 276, flagged: 38 },
  { week: 'W4', analyses: 312, flagged: 49 },
  { week: 'W5', analyses: 342, flagged: 46 },
];
