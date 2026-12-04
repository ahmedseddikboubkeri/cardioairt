import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileHeart,
  FlaskConical,
  HeartPulse,
  Printer,
  Save,
  Search,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import type { ClinicalReport } from '@/types';
import { DemoBanner } from '@/components/shared/DemoBanner';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { cn } from '@/utils/cn';
import {
  formatDateTime,
  formatShortDate,
  maskMrn,
  maskPatientName,
} from '@/utils/formatters';

type ReportStatusFilter = 'All' | 'Finalized (Demo)' | 'Draft Review';

function buildExportSummaryText(report: ClinicalReport, privacyMode: boolean): string {
  const name = maskPatientName(report.patientName, privacyMode);
  const mrn = maskMrn(report.patientMrn, privacyMode);
  const prText = report.ecgSummary.prMs > 0 ? `${report.ecgSummary.prMs} ms` : 'Absent / N/A (0 ms)';

  return [
    '============================================================',
    'CARDIOAI — SIMULATED CLINICAL ECG REPORT SUMMARY (DEMO ONLY)',
    '============================================================',
    `Report Number : ${report.reportNumber}`,
    `Status        : ${report.status}`,
    `Created At    : ${formatDateTime(report.createdAt)}`,
    `Updated At    : ${formatDateTime(report.updatedAt)}`,
    `Signed By     : ${report.signedBy}`,
    '',
    '--- PATIENT INFORMATION (SYNTHETIC) ---',
    `Patient Name  : ${name}`,
    `MRN           : ${mrn}`,
    `Age / Sex     : ${report.patientAge} yrs / ${report.patientSex}`,
    `Recording ID  : ${report.recordingId}`,
    `Analysis ID   : ${report.analysisId}`,
    '',
    '--- ECG SUMMARY METRICS ---',
    `Heart Rate    : ${report.ecgSummary.heartRateBpm} bpm`,
    `Duration      : ${report.ecgSummary.durationSec} s`,
    `Sample Rate   : ${report.ecgSummary.sampleRateHz} Hz`,
    `PR Interval   : ${prText}`,
    `QRS Duration  : ${report.ecgSummary.qrsMs} ms`,
    `QTc Interval  : ${report.ecgSummary.qtcMs} ms`,
    '',
    'Key Findings:',
    ...report.ecgSummary.keyFindings.map((f, idx) => `  ${idx + 1}. ${f}`),
    '',
    '--- SIMULATED AI PREDICTION (DEMO / SIMULATED) ---',
    `Predicted Rhythm : ${report.predictedClass}`,
    `Confidence Score : ${report.confidenceScore.toFixed(1)}%`,
    `Risk Level       : ${report.riskLevel.toUpperCase()}`,
    '',
    '--- PHYSICIAN ANNOTATION ---',
    report.physicianAnnotation.trim() || '(No annotation entered)',
    '',
    '------------------------------------------------------------',
    'MEDICAL DISCLAIMER: This report is generated strictly from',
    'synthetic/simulated frontend prototype data for demonstration',
    'purposes only. It is NOT intended for clinical diagnosis,',
    'medical decision-making, or patient care.',
    '------------------------------------------------------------',
  ].join('\n');
}

export function ReportsPage() {
  const [searchParams] = useSearchParams();
  const reports = useAppStore((s) => s.reports);
  const settings = useAppStore((s) => s.settings);
  const updateReportAnnotation = useAppStore((s) => s.updateReportAnnotation);

  const initialReportId = searchParams.get('reportId');

  const [searchQuery, setSearchQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<ReportStatusFilter>('All');
  const [selectedReportId, setSelectedReportId] = React.useState<string | null>(
    initialReportId ?? reports[0]?.id ?? null
  );
  const [annotationDraft, setAnnotationDraft] = React.useState('');

  const filteredReports = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports
      .filter((r) => {
        if (statusFilter !== 'All' && r.status !== statusFilter) return false;
        if (!q) return true;
        return (
          r.reportNumber.toLowerCase().includes(q) ||
          r.patientName.toLowerCase().includes(q) ||
          r.patientMrn.toLowerCase().includes(q) ||
          r.predictedClass.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [reports, searchQuery, statusFilter]);

  // Keep selection valid as list updates
  React.useEffect(() => {
    if (reports.length === 0) {
      setSelectedReportId(null);
      return;
    }
    const stillExists = reports.some((r) => r.id === selectedReportId);
    if (!stillExists) {
      setSelectedReportId(filteredReports[0]?.id ?? reports[0]?.id ?? null);
    }
  }, [reports, filteredReports, selectedReportId]);

  const selectedReport = React.useMemo(
    () => reports.find((r) => r.id === selectedReportId) ?? filteredReports[0] ?? null,
    [reports, filteredReports, selectedReportId]
  );

  // Sync draft textarea whenever selected report changes or store updates
  React.useEffect(() => {
    setAnnotationDraft(selectedReport?.physicianAnnotation ?? '');
  }, [selectedReport?.id, selectedReport?.physicianAnnotation]);

  const isAnnotationDirty =
    selectedReport !== null && annotationDraft !== selectedReport.physicianAnnotation;

  // Publish the dirty flag so the shell can confirm before an early exit.
  const setUnsavedChanges = useAppStore((s) => s.setUnsavedChanges);
  React.useEffect(() => {
    setUnsavedChanges(isAnnotationDirty);
    return () => setUnsavedChanges(false);
  }, [isAnnotationDirty, setUnsavedChanges]);

  const handleSaveNotes = () => {
    if (!selectedReport) return;
    updateReportAnnotation(selectedReport.id, annotationDraft, false);
  };

  const handleFinalizeReport = () => {
    if (!selectedReport) return;
    updateReportAnnotation(selectedReport.id, annotationDraft, true);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportTxt = () => {
    if (!selectedReport) return;
    const content = buildExportSummaryText(selectedReport, settings.privacyMode);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedReport.reportNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="no-print space-y-4">
        <DemoBanner label="DEMO / SIMULATED REPORTS — Generated from synthetic patient records for frontend clinical workflow preview only." />

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[var(--text-main)]">
                Clinical ECG Reports
              </h1>
              <Badge variant="demo">DEMO / SIMULATED</Badge>
            </div>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Review simulated AI rhythm summaries, edit physician notes, and print or export
              structured prototype reports.
            </p>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Report List & Filters */}
        <div className="no-print space-y-4 lg:col-span-4">
          <Card>
            <CardContent className="space-y-3 p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search report #, patient, MRN..."
                  aria-label="Search reports"
                  className="pl-9"
                />
              </div>

              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ReportStatusFilter)}
                aria-label="Filter reports by status"
              >
                <option value="All">All Report Statuses</option>
                <option value="Finalized (Demo)">Finalized (Demo)</option>
                <option value="Draft Review">Draft Review</option>
              </Select>

              <div className="flex items-center justify-between pt-1 text-xs text-[var(--text-secondary)]">
                <span>
                  <span className="font-mono-clinical font-semibold text-[var(--text-main)] tabular-nums">
                    {filteredReports.length}
                  </span>{' '}
                  reports
                </span>
                <span className="text-[11px]">Select to preview</span>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-2.5">
            {filteredReports.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center">
                  <FileHeart className="mx-auto h-8 w-8 text-[var(--text-secondary)] opacity-50" />
                  <p className="mt-2 text-sm font-semibold text-[var(--text-main)]">
                    No matching reports
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Try clearing the search query or status filter.
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredReports.map((report) => {
                const isSelected = selectedReport?.id === report.id;
                return (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => setSelectedReportId(report.id)}
                    className={cn(
                      'w-full rounded-2xl border p-4 text-left transition-all cursor-pointer',
                      isSelected
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]/50 shadow-xs ring-1 ring-[var(--color-primary)]/30 bg-[var(--bg-surface-2)]/30'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)]'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono-clinical text-xs font-semibold text-[var(--color-primary)] dark:text-blue-400">
                        {report.reportNumber}
                      </span>
                      <Badge
                        variant={report.status === 'Finalized (Demo)' ? 'normal' : 'warning'}
                      >
                        {report.status}
                      </Badge>
                    </div>

                    <p className="mt-2 font-semibold text-[var(--text-main)]">
                      {maskPatientName(report.patientName, settings.privacyMode)}
                    </p>
                    <p className="font-mono-clinical text-[11px] text-[var(--text-secondary)]">
                      {maskMrn(report.patientMrn, settings.privacyMode)}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                      <span className="truncate text-xs font-medium text-[var(--text-main)]">
                        {report.predictedClass}
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                        {formatShortDate(report.createdAt)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Report Preview & Printable Layout */}
        <div className="lg:col-span-8">
          {!selectedReport ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-20 text-center">
                <FileHeart className="h-10 w-10 text-[var(--text-secondary)] opacity-50" />
                <p className="mt-3 text-sm font-semibold text-[var(--text-main)]">
                  Select a report to preview
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Choose any synthetic ECG report from the list on the left.
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card className="print-only-surface overflow-hidden">
              {/* Printable Report Header */}
              <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#06B6D4] text-white shadow-sm">
                      <HeartPulse className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-lg font-bold tracking-tight text-[var(--text-main)]">
                          CardioAI
                        </span>
                        <Badge variant="demo">PROTOTYPE REPORT</Badge>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Simulated Electrocardiography Clinical Summary
                      </p>
                    </div>
                  </div>

                  <div className="no-print flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" onClick={handleExportTxt}>
                      <Download className="h-4 w-4" />
                      <span>Export Summary (.txt)</span>
                    </Button>
                    <Button variant="primary" size="sm" onClick={handlePrint}>
                      <Printer className="h-4 w-4" />
                      <span>Print Report</span>
                    </Button>
                  </div>
                </div>

                {/* Report Metadata Strip */}
                <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Report Number
                    </p>
                    <p className="font-mono-clinical mt-0.5 text-sm font-bold text-[var(--text-main)]">
                      {selectedReport.reportNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Report Date
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-[var(--text-main)] tabular-nums">
                      {formatDateTime(selectedReport.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Workflow Status
                    </p>
                    <div className="mt-1">
                      <Badge
                        variant={
                          selectedReport.status === 'Finalized (Demo)' ? 'normal' : 'warning'
                        }
                      >
                        {selectedReport.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>

              <CardContent className="space-y-6 p-6">
                {/* Patient Information Grid */}
                <section aria-labelledby="patient-info-heading">
                  <h2
                    id="patient-info-heading"
                    className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    Patient Information (Synthetic)
                  </h2>
                  <div className="grid grid-cols-2 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 p-4 sm:grid-cols-3">
                    <div>
                      <p className="text-[11px] text-[var(--text-secondary)]">Patient Name</p>
                      <p className="mt-0.5 text-sm font-semibold text-[var(--text-main)]">
                        {maskPatientName(selectedReport.patientName, settings.privacyMode)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--text-secondary)]">Medical Record #</p>
                      <p className="font-mono-clinical mt-0.5 text-sm font-semibold text-[var(--text-main)]">
                        {maskMrn(selectedReport.patientMrn, settings.privacyMode)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--text-secondary)]">Demographics</p>
                      <p className="mt-0.5 text-sm font-medium text-[var(--text-main)] tabular-nums">
                        {selectedReport.patientAge} yrs · {selectedReport.patientSex}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--text-secondary)]">Recording ID</p>
                      <p className="font-mono-clinical mt-0.5 text-xs font-medium text-[var(--color-primary)] dark:text-blue-400">
                        {selectedReport.recordingId}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--text-secondary)]">Analysis ID</p>
                      <p className="font-mono-clinical mt-0.5 text-xs font-medium text-[var(--text-main)]">
                        {selectedReport.analysisId}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--text-secondary)]">Reviewing Clinician</p>
                      <p className="mt-0.5 text-xs font-medium text-[var(--text-main)]">
                        {selectedReport.signedBy}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Simulated AI Prediction Card */}
                <section aria-labelledby="ai-prediction-heading">
                  <div className="rounded-2xl border border-blue-200/80 bg-[var(--color-primary-subtle)]/40 p-4 dark:border-blue-900/60 bg-[var(--bg-surface-2)]/20">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FlaskConical className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
                        <h2
                          id="ai-prediction-heading"
                          className="text-xs font-semibold uppercase tracking-wider text-[var(--text-main)]"
                        >
                          Simulated AI Prediction
                        </h2>
                      </div>
                      <Badge variant="demo">DEMO / SIMULATED</Badge>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-lg font-bold text-[var(--text-main)]">
                          {selectedReport.predictedClass}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          Illustrative prototype output — requires clinician verification in real
                          settings
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-[11px] text-[var(--text-secondary)]">Confidence</p>
                          <p className="font-mono-clinical text-lg font-bold text-[var(--color-primary)] tabular-nums dark:text-blue-400">
                            {selectedReport.confidenceScore.toFixed(1)}%
                          </p>
                        </div>
                        <RiskBadge level={selectedReport.riskLevel} />
                      </div>
                    </div>
                  </div>
                </section>

                {/* ECG Summary Metrics + Key Findings */}
                <section aria-labelledby="ecg-summary-heading" className="space-y-4">
                  <h2
                    id="ecg-summary-heading"
                    className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    ECG Summary & Interval Measurements
                  </h2>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3">
                      <p className="text-[11px] text-[var(--text-secondary)]">Heart Rate</p>
                      <p className="font-mono-clinical mt-1 text-base font-bold text-[var(--text-main)] tabular-nums">
                        {selectedReport.ecgSummary.heartRateBpm}{' '}
                        <span className="text-xs font-normal text-[var(--text-secondary)]">
                          bpm
                        </span>
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3">
                      <p className="text-[11px] text-[var(--text-secondary)]">Duration</p>
                      <p className="font-mono-clinical mt-1 text-base font-bold text-[var(--text-main)] tabular-nums">
                        {selectedReport.ecgSummary.durationSec}s
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3">
                      <p className="text-[11px] text-[var(--text-secondary)]">Sample Rate</p>
                      <p className="font-mono-clinical mt-1 text-base font-bold text-[var(--text-main)] tabular-nums">
                        {selectedReport.ecgSummary.sampleRateHz}{' '}
                        <span className="text-xs font-normal text-[var(--text-secondary)]">Hz</span>
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3">
                      <p className="text-[11px] text-[var(--text-secondary)]">PR Interval</p>
                      <p className="font-mono-clinical mt-1 text-base font-bold text-[var(--text-main)] tabular-nums">
                        {selectedReport.ecgSummary.prMs > 0
                          ? `${selectedReport.ecgSummary.prMs} ms`
                          : 'N/A (0)'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3">
                      <p className="text-[11px] text-[var(--text-secondary)]">QRS Duration</p>
                      <p className="font-mono-clinical mt-1 text-base font-bold text-[var(--text-main)] tabular-nums">
                        {selectedReport.ecgSummary.qrsMs}{' '}
                        <span className="text-xs font-normal text-[var(--text-secondary)]">ms</span>
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3">
                      <p className="text-[11px] text-[var(--text-secondary)]">QTc (Bazett)</p>
                      <p className="font-mono-clinical mt-1 text-base font-bold text-[var(--text-main)] tabular-nums">
                        {selectedReport.ecgSummary.qtcMs}{' '}
                        <span className="text-xs font-normal text-[var(--text-secondary)]">ms</span>
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] p-4">
                    <p className="text-xs font-semibold text-[var(--text-main)]">Key Findings</p>
                    <ul className="mt-2 space-y-1.5 text-sm text-[var(--text-main)]">
                      {selectedReport.ecgSummary.keyFindings.map((finding, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-primary-subtle)]" />
                          <span>{finding}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>

                {/* Physician Annotation Section */}
                <section aria-labelledby="physician-annotation-heading" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2
                      id="physician-annotation-heading"
                      className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Physician Annotation & Clinical Notes
                    </h2>
                    <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                      Last updated: {formatDateTime(selectedReport.updatedAt)}
                    </span>
                  </div>

                  <div className="no-print space-y-3">
                    <Textarea
                      value={annotationDraft}
                      onChange={(e) => setAnnotationDraft(e.target.value)}
                      rows={4}
                      placeholder="Enter clinician observations, rhythm correlation, or simulated follow-up instructions..."
                      aria-label="Physician annotation"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-[var(--text-secondary)]">
                        {isAnnotationDirty
                          ? 'Unsaved edits in local prototype session'
                          : 'Notes synced with local prototype store'}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleSaveNotes}
                          disabled={!isAnnotationDirty}
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>Save Notes</span>
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={handleFinalizeReport}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {selectedReport.status === 'Finalized (Demo)'
                              ? 'Update Finalized Report (Demo)'
                              : 'Finalize Report (Demo)'}
                          </span>
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Print-safe full annotation text (avoids textarea clipping on print) */}
                  <div className="hidden rounded-xl border border-[var(--border-subtle)] p-4 text-sm whitespace-pre-wrap text-[var(--text-main)] print:block">
                    {annotationDraft.trim() || 'No physician annotation recorded.'}
                  </div>
                </section>

                {/* Prominent Medical Disclaimer */}
                <section
                  aria-label="Medical Disclaimer"
                  className="rounded-xl border border-amber-300/80 bg-amber-50/70 p-4 dark:border-amber-800/70 dark:bg-amber-950/30"
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309] dark:text-amber-400"
                      aria-hidden="true"
                    />
                    <div className="space-y-1 text-xs leading-relaxed text-[#78350F] dark:text-amber-200">
                      <p className="font-bold uppercase tracking-wide">
                        Medical Disclaimer — Synthetic Prototype Data Only
                      </p>
                      <p>
                        This report was generated exclusively from synthetic/simulated frontend
                        prototype data for interface and workflow demonstration purposes. All AI
                        predictions, confidence scores, ECG intervals, and patient identifiers are
                        illustrative placeholders and are{' '}
                        <strong>NOT intended for clinical diagnosis, treatment, or patient care</strong>.
                      </p>
                    </div>
                  </div>
                </section>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

