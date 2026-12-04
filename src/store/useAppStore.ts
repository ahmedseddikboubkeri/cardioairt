import { create } from 'zustand';
import { patientService } from '@/services/mock/patientService';
import { recordingService } from '@/services/mock/recordingService';
import { analysisService } from '@/services/mock/analysisService';
import { reportService } from '@/services/mock/reportService';
import type {
  ClinicalReport,
  ECGAnalysisResult,
  ECGAnnotation,
  ECGRecording,
  NewPatientInput,
  Patient,
} from '@/types';

export interface AppToast {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}

export interface UserSettings {
  displayName: string;
  roleTitle: string;
  department: string;
  theme: 'light' | 'dark';
  privacyMode: boolean;
  defaultSweepSpeed: 12.5 | 25 | 50;
  defaultGain: 5 | 10 | 20;
  showGridByDefault: boolean;
  notifyCriticalAlerts: boolean;
  notifyAnalysisComplete: boolean;
  notifyWeeklyDigest: boolean;
}

const SETTINGS_KEY = 'cardioai_settings_v1';

const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Dr. Marcus Hale',
  roleTitle: 'Senior Electrophysiologist (Demo)',
  department: 'Cardiology Telemetry',
  theme: 'light',
  privacyMode: false,
  defaultSweepSpeed: 25,
  defaultGain: 10,
  showGridByDefault: true,
  notifyCriticalAlerts: true,
  notifyAnalysisComplete: true,
  notifyWeeklyDigest: false,
};

function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface AppState {
  patients: Patient[];
  recordings: ECGRecording[];
  analyses: ECGAnalysisResult[];
  reports: ClinicalReport[];
  settings: UserSettings;
  toasts: AppToast[];
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  /** True while a page has local edits that are not persisted yet. Pages set and clear this. */
  unsavedChanges: boolean;

  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setUnsavedChanges: (dirty: boolean) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  toggleTheme: () => void;
  togglePrivacyMode: () => void;

  addPatient: (input: NewPatientInput) => Patient;
  addUploadedRecording: (params: Parameters<typeof recordingService.addUploadedRecording>[0]) => ECGRecording;
  addAnnotationToRecording: (
    recordingId: string,
    annotation: Omit<ECGAnnotation, 'id' | 'createdAt'>
  ) => void;
  runSimulatedAnalysis: (recordingId: string) => Promise<ECGAnalysisResult | undefined>;
  updateReportAnnotation: (reportId: string, annotation: string, finalize?: boolean) => void;
  createReportFromAnalysis: (analysisId: string) => ClinicalReport | undefined;

  pushToast: (toast: Omit<AppToast, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetAllDemoData: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  patients: patientService.getAll(),
  recordings: recordingService.getAll(),
  analyses: analysisService.getAll(),
  reports: reportService.getAll(),
  settings: loadSettings(),
  toasts: [],
  sidebarCollapsed: false,
  mobileMenuOpen: false,
  unsavedChanges: false,

  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setUnsavedChanges: (dirty) => set({ unsavedChanges: dirty }),

  updateSettings: (patch) =>
    set((state) => {
      const next = { ...state.settings, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return { settings: next };
    }),

  toggleTheme: () => {
    const current = get().settings.theme;
    get().updateSettings({ theme: current === 'light' ? 'dark' : 'light' });
  },

  togglePrivacyMode: () => {
    const current = get().settings.privacyMode;
    get().updateSettings({ privacyMode: !current });
  },

  addPatient: (input) => {
    const created = patientService.create(input);
    set({ patients: patientService.getAll() });
    get().pushToast({
      title: 'Patient Added (Demo)',
      description: `${created.fullName} (${created.mrn}) added to local cohort.`,
      variant: 'success',
    });
    return created;
  },

  addUploadedRecording: (params) => {
    const rec = recordingService.addUploadedRecording(params);
    set({ recordings: recordingService.getAll() });
    get().pushToast({
      title: 'ECG File Loaded (Demo)',
      description: `${rec.fileName ?? rec.id} parsed at ${rec.sampleRateHz} Hz.`,
      variant: 'success',
    });
    return rec;
  },

  addAnnotationToRecording: (recordingId, annotation) => {
    const updated = recordingService.addAnnotation(recordingId, annotation);
    if (updated) {
      set({ recordings: recordingService.getAll() });
      get().pushToast({
        title: 'Annotation Saved',
        description: `Marker "${annotation.label}" added at ${annotation.timeSec.toFixed(2)}s.`,
        variant: 'info',
      });
    }
  },

  runSimulatedAnalysis: async (recordingId) => {
    const recording = get().recordings.find((r) => r.id === recordingId);
    if (!recording) return undefined;

    const result = await analysisService.simulateAnalysis(recording);
    recordingService.updateStatus(
      recordingId,
      result.riskLevel === 'abnormal' ? 'Flagged' : 'Analyzed'
    );

    set({
      analyses: analysisService.getAll(),
      recordings: recordingService.getAll(),
    });

    get().pushToast({
      title: 'Simulated Analysis Complete',
      description: `DEMO classification: ${result.predictedClass} (${result.confidenceScore}%).`,
      variant: result.riskLevel === 'abnormal' ? 'warning' : 'success',
    });

    return result;
  },

  updateReportAnnotation: (reportId, annotation, finalize = false) => {
    reportService.updatePhysicianAnnotation(reportId, annotation, finalize);
    set({ reports: reportService.getAll() });
    get().pushToast({
      title: finalize ? 'Report Finalized (Demo)' : 'Notes Saved',
      description: 'Physician annotation updated locally.',
      variant: 'success',
    });
  },

  createReportFromAnalysis: (analysisId) => {
    const analysis = get().analyses.find((a) => a.id === analysisId);
    if (!analysis) return undefined;
    const patient = get().patients.find((p) => p.id === analysis.patientId);
    const recording = get().recordings.find((r) => r.id === analysis.recordingId);
    if (!patient || !recording) return undefined;

    const report = reportService.createFromAnalysis(patient, recording, analysis);
    set({ reports: reportService.getAll() });
    get().pushToast({
      title: 'Report Generated (Demo)',
      description: `${report.reportNumber} is ready in Reports.`,
      variant: 'success',
    });
    return report;
  },

  pushToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 4200);
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  resetAllDemoData: () => {
    set({
      patients: patientService.reset(),
      recordings: recordingService.reset(),
      analyses: analysisService.reset(),
      reports: reportService.reset(),
    });
    get().pushToast({
      title: 'Demo Data Reset',
      description: 'Restored default synthetic patients, recordings, analyses, and reports.',
      variant: 'info',
    });
  },
}));
