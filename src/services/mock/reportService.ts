import { SEED_REPORTS } from '@/data/reports';
import type { ClinicalReport, ECGAnalysisResult, ECGRecording, Patient } from '@/types';

const STORAGE_KEY = 'cardioai_reports_v1';

function readStoredReports(): ClinicalReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_REPORTS;
    const parsed = JSON.parse(raw) as ClinicalReport[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_REPORTS;
  } catch {
    return SEED_REPORTS;
  }
}

function saveReports(reports: ClinicalReport[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
  } catch {
    // Ignore storage quota errors
  }
}

export const reportService = {
  getAll(): ClinicalReport[] {
    return readStoredReports();
  },

  getById(id: string): ClinicalReport | undefined {
    return readStoredReports().find((r) => r.id === id);
  },

  updatePhysicianAnnotation(reportId: string, annotation: string, finalize = false): ClinicalReport | undefined {
    const current = readStoredReports();
    const idx = current.findIndex((r) => r.id === reportId);
    if (idx === -1) return undefined;

    const existing = current[idx]!;
    const updatedReport: ClinicalReport = {
      ...existing,
      physicianAnnotation: annotation,
      status: finalize ? 'Finalized (Demo)' : existing.status,
      updatedAt: new Date().toISOString(),
    };

    const next = [...current];
    next[idx] = updatedReport;
    saveReports(next);
    return updatedReport;
  },

  createFromAnalysis(patient: Patient, recording: ECGRecording, analysis: ECGAnalysisResult): ClinicalReport {
    const current = readStoredReports();
    const existing = current.find((r) => r.analysisId === analysis.id);
    if (existing) return existing;

    const nextIdx = current.length + 1;
    const nowIso = new Date().toISOString();
    const report: ClinicalReport = {
      id: `REP-${2000 + nextIdx}`,
      reportNumber: `CARDIO-DEMO-2026-${String(nextIdx).padStart(3, '0')}`,
      patientId: patient.id,
      patientName: patient.fullName,
      patientMrn: patient.mrn,
      patientAge: patient.age,
      patientSex: patient.sex,
      recordingId: recording.id,
      analysisId: analysis.id,
      createdAt: nowIso,
      updatedAt: nowIso,
      status: 'Draft Review',
      predictedClass: analysis.predictedClass,
      riskLevel: analysis.riskLevel,
      confidenceScore: analysis.confidenceScore,
      ecgSummary: {
        heartRateBpm: recording.heartRateBpm,
        durationSec: recording.durationSec,
        sampleRateHz: recording.sampleRateHz,
        prMs: analysis.intervals.prMs,
        qrsMs: analysis.intervals.qrsMs,
        qtcMs: analysis.intervals.qtcMs,
        keyFindings: [
          analysis.summaryNote,
          `Lead configuration: ${recording.primaryLead} primary (${recording.availableLeads.length} leads available).`,
          `Simulated intervals — QRS: ${analysis.intervals.qrsMs} ms, QTc: ${analysis.intervals.qtcMs} ms.`,
        ],
      },
      physicianAnnotation: 'Pending clinician review (Demo prototype record).',
      signedBy: `${patient.attendingPhysician} (Demo)`,
      isSimulated: true,
    };

    saveReports([report, ...current]);
    return report;
  },

  reset(): ClinicalReport[] {
    saveReports(SEED_REPORTS);
    return SEED_REPORTS;
  },
};
