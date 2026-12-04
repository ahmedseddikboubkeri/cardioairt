import * as React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Clock,
  Cpu,
  Download,
  FileHeart,
  FileSpreadsheet,
  FlaskConical,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import type { ECGLead, ECGRecording } from '@/types';
import { generateSyntheticECG } from '@/utils/ecgGenerator';
import { parseECGFile } from '@/utils/fileParser';
import {
  formatDateTime,
  formatDuration,
  maskMrn,
  maskPatientName,
} from '@/utils/formatters';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { DemoBanner } from '@/components/shared/DemoBanner';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { ECGViewer } from '@/components/ecg/ECGViewer';

const SIMULATION_STEPS = [
  'Preprocessing Signal...',
  'Extracting R-R & QRS Morphology...',
  'Simulating Classification...',
] as const;

interface PendingAnnotationDraft {
  timeSec: number;
  amplitudeMv: number;
  lead: ECGLead;
  label: string;
  note: string;
}

export function ECGAnalysisPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryRecordingId = searchParams.get('recordingId');

  const recordings = useAppStore((s) => s.recordings);
  const patients = useAppStore((s) => s.patients);
  const analyses = useAppStore((s) => s.analyses);
  const settings = useAppStore((s) => s.settings);
  const addUploadedRecording = useAppStore((s) => s.addUploadedRecording);
  const addAnnotationToRecording = useAppStore((s) => s.addAnnotationToRecording);
  const runSimulatedAnalysis = useAppStore((s) => s.runSimulatedAnalysis);
  const createReportFromAnalysis = useAppStore((s) => s.createReportFromAnalysis);

  const privacyMode = settings.privacyMode;

  const [selectedRecordingId, setSelectedRecordingId] = React.useState<string>(() => {
    if (queryRecordingId && recordings.some((r) => r.id === queryRecordingId)) {
      return queryRecordingId;
    }
    return recordings[0]?.id ?? '';
  });

  // Keep selected recording synced if URL search param changes externally
  React.useEffect(() => {
    if (queryRecordingId && recordings.some((r) => r.id === queryRecordingId)) {
      setSelectedRecordingId(queryRecordingId);
    } else if (!recordings.some((r) => r.id === selectedRecordingId) && recordings[0]) {
      setSelectedRecordingId(recordings[0].id);
    }
  }, [queryRecordingId, recordings, selectedRecordingId]);

  const activeRecording: ECGRecording | undefined = React.useMemo(
    () => recordings.find((r) => r.id === selectedRecordingId) ?? recordings[0],
    [recordings, selectedRecordingId]
  );

  const activeAnalysis = React.useMemo(
    () =>
      activeRecording
        ? analyses.find((a) => a.recordingId === activeRecording.id)
        : undefined,
    [analyses, activeRecording]
  );

  const [selectedLead, setSelectedLead] = React.useState<ECGLead>(
    activeRecording?.primaryLead ?? 'II'
  );
  const [selectedInterval, setSelectedInterval] = React.useState<{
    startSec: number;
    endSec: number;
  } | null>(null);
  const [focusedEpisodeId, setFocusedEpisodeId] = React.useState<string | null>(null);

  // Annotation composer state
  const [pendingAnnotation, setPendingAnnotation] =
    React.useState<PendingAnnotationDraft | null>(null);

  // Upload state
  const [uploadPatientId, setUploadPatientId] = React.useState<string>(
    patients[0]?.id ?? ''
  );
  const [isDragOver, setIsDragOver] = React.useState(false);
  const [uploadStatus, setUploadStatus] = React.useState<{
    state: 'idle' | 'loading' | 'success' | 'error';
    message?: string;
    fileName?: string;
  }>({ state: 'idle' });
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // AI simulation loading state
  const [simulationState, setSimulationState] = React.useState<{
    running: boolean;
    stepIndex: number;
  }>({ running: false, stepIndex: 0 });
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Ensure uploadPatientId stays valid if demo data resets
  React.useEffect(() => {
    if (!patients.some((p) => p.id === uploadPatientId) && patients[0]) {
      setUploadPatientId(patients[0].id);
    }
  }, [patients, uploadPatientId]);

  // Reset per-recording transient UI when switching recordings
  React.useEffect(() => {
    if (!activeRecording) return;
    setSelectedLead(activeRecording.primaryLead);
    setSelectedInterval(null);
    setFocusedEpisodeId(null);
    setPendingAnnotation(null);
  }, [activeRecording?.id, activeRecording?.primaryLead]);

  const handleSelectRecording = (recId: string) => {
    setSelectedRecordingId(recId);
    setSearchParams({ recordingId: recId }, { replace: true });
  };

  // Generate deterministic ECGSignalData (incorporating custom Lead II samples if uploaded)
  const ecgSignal = React.useMemo(() => {
    if (!activeRecording) {
      return generateSyntheticECG({
        rhythm: 'Normal Sinus Rhythm',
        heartRateBpm: 72,
        durationSec: 10,
        sampleRateHz: 250,
        seedKey: 'fallback',
      });
    }
    return generateSyntheticECG({
      rhythm: activeRecording.rhythmPattern,
      heartRateBpm: activeRecording.heartRateBpm,
      durationSec: activeRecording.durationSec,
      sampleRateHz: activeRecording.sampleRateHz,
      seedKey: activeRecording.id,
      customPrimaryLeadSamples: activeRecording.customLeadSamples?.II,
      primaryLead: activeRecording.primaryLead,
    });
  }, [activeRecording]);

  const displayedEpisodes = React.useMemo(() => {
    if (!activeRecording) return [];
    if (activeRecording.episodes.length > 0) return activeRecording.episodes;
    return activeAnalysis?.detectedEpisodes ?? [];
  }, [activeRecording, activeAnalysis]);

  const processUploadedFile = async (file: File) => {
    const targetPatient =
      patients.find((p) => p.id === uploadPatientId) ?? patients[0];
    if (!targetPatient) {
      setUploadStatus({
        state: 'error',
        message: 'No patient profile is available to attach this recording.',
      });
      return;
    }

    setUploadStatus({
      state: 'loading',
      fileName: file.name,
      message: `Validating and parsing ${file.name}...`,
    });

    try {
      const parsed = await parseECGFile(file);
      const created = addUploadedRecording({
        patientId: targetPatient.id,
        patientName: targetPatient.fullName,
        patientMrn: targetPatient.mrn,
        fileName: file.name,
        sourceType: parsed.sourceType,
        sampleRateHz: parsed.sampleRateHz,
        durationSec: parsed.durationSec,
        samples: parsed.samples,
      });

      setUploadStatus({
        state: 'success',
        fileName: file.name,
        message: `Loaded ${parsed.samples.length.toLocaleString()} samples (${parsed.durationSec}s at ${parsed.sampleRateHz} Hz) as ${created.id}.`,
      });
      handleSelectRecording(created.id);
    } catch (err) {
      setUploadStatus({
        state: 'error',
        fileName: file.name,
        message:
          err instanceof Error
            ? err.message
            : 'Unable to parse ECG file. Please check the file format.',
      });
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processUploadedFile(file);
    }
    // Reset input so re-selecting the same file works
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processUploadedFile(file);
    }
  };

  const handleDownloadSampleCsv = () => {
    const sampleSignal = generateSyntheticECG({
      rhythm: 'Normal Sinus Rhythm',
      heartRateBpm: 74,
      durationSec: 5,
      sampleRateHz: 250,
      seedKey: 'cardioai-sample-csv-5s',
    });
    const samples = sampleSignal.leads.II;
    const lines = [
      '# CardioAI Demo Synthetic Lead II ECG (250 Hz, 5.0s, mV)',
      '# time_sec,lead_ii_mv',
      ...samples.map((mv, idx) => `${(idx / 250).toFixed(3)},${mv.toFixed(4)}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cardioai-sample-lead-ii-5s.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleOpenAnnotationComposer = (coords: {
    timeSec: number;
    amplitudeMv: number;
    lead: ECGLead;
  }) => {
    setPendingAnnotation({
      timeSec: coords.timeSec,
      amplitudeMv: coords.amplitudeMv,
      lead: coords.lead,
      label: '',
      note: '',
    });
  };

  const handleSaveAnnotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRecording || !pendingAnnotation) return;
    const trimmedLabel = pendingAnnotation.label.trim() || 'Clinical Marker';
    const trimmedNote =
      pendingAnnotation.note.trim() ||
      `Clinician marker placed on Lead ${pendingAnnotation.lead} at ${pendingAnnotation.timeSec.toFixed(2)}s.`;

    addAnnotationToRecording(activeRecording.id, {
      timeSec: pendingAnnotation.timeSec,
      amplitudeMv: pendingAnnotation.amplitudeMv,
      lead: pendingAnnotation.lead,
      label: trimmedLabel,
      note: trimmedNote,
      author: settings.displayName,
    });
    setPendingAnnotation(null);
  };

  const handleFocusEpisode = (epId: string, startSec: number, endSec: number) => {
    setFocusedEpisodeId(epId);
    setSelectedInterval({
      startSec: Number(startSec.toFixed(2)),
      endSec: Number(endSec.toFixed(2)),
    });
  };

  const handleStartSimulatedAnalysis = async () => {
    if (!activeRecording || simulationState.running) return;
    const targetId = activeRecording.id;

    setSimulationState({ running: true, stepIndex: 0 });
    await new Promise((r) => setTimeout(r, 420));
    if (!mountedRef.current) return;

    setSimulationState({ running: true, stepIndex: 1 });
    await new Promise((r) => setTimeout(r, 460));
    if (!mountedRef.current) return;

    setSimulationState({ running: true, stepIndex: 2 });
    await runSimulatedAnalysis(targetId);

    if (mountedRef.current) {
      setSimulationState({ running: false, stepIndex: 0 });
    }
  };

  const handleGenerateReport = () => {
    if (!activeAnalysis) return;
    const report = createReportFromAnalysis(activeAnalysis.id);
    if (report) {
      navigate('/app/reports');
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Prototype Disclaimer Banner */}
      <DemoBanner />

      {/* Header & Recording / Patient Switcher */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text-main)]">
              ECG Signal Analysis &amp; Upload Studio
            </h1>
            <Badge variant="demo">DEMO / SIMULATED</Badge>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Inspect synthetic multi-lead waveforms, upload local CSV/TXT/JSON strips, mark
            intervals, and run illustrative AI rhythm simulation.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="flex flex-col gap-1 text-xs font-medium text-[var(--text-secondary)] sm:min-w-[320px]">
            <span>Active Recording / Patient</span>
            <Select
              value={activeRecording?.id ?? ''}
              onChange={(e) => handleSelectRecording(e.target.value)}
              aria-label="Select ECG recording"
              className="h-9 text-xs"
            >
              {recordings.map((rec) => (
                <option key={rec.id} value={rec.id}>
                  {rec.id} · {maskPatientName(rec.patientName, privacyMode)} (
                  {maskMrn(rec.patientMrn, privacyMode)}) — {rec.rhythmPattern}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left / Primary Column: Upload + Interactive Viewer + Annotations */}
        <div className="space-y-5 xl:col-span-8">
          {/* Upload Interface Card */}
          <Card>
            <CardHeader className="flex-wrap pb-3">
              <div className="min-w-0 flex-1 basis-60">
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
                  <span>Upload ECG Waveform (Client-Side Demo Parser)</span>
                </CardTitle>
                <CardDescription className="mt-1">
                  Parse local <span className="font-mono-clinical">.csv</span>,{' '}
                  <span className="font-mono-clinical">.txt</span>, or{' '}
                  <span className="font-mono-clinical">.json</span> single-lead telemetry into
                  Lead II without leaving your browser.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadSampleCsv}
                className="shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download Sample CSV
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="md:col-span-1">
                  <label className="block space-y-1.5 text-xs font-medium text-[var(--text-secondary)]">
                    <span>Assign to Patient (Demo)</span>
                    <Select
                      value={uploadPatientId}
                      onChange={(e) => setUploadPatientId(e.target.value)}
                      aria-label="Target patient for uploaded ECG"
                      className="h-10 text-xs"
                    >
                      {patients.map((p) => (
                        <option key={p.id} value={p.id}>
                          {maskPatientName(p.fullName, privacyMode)} ·{' '}
                          {maskMrn(p.mrn, privacyMode)}
                        </option>
                      ))}
                    </Select>
                  </label>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  aria-label="Drop ECG file here or click to browse"
                  className={cn(
                    'md:col-span-2 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-4 text-center transition-colors',
                    isDragOver
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]/70 bg-[var(--bg-surface-2)]/30'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 hover:border-[var(--color-primary)]/60'
                  )}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.txt,.json"
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-main)]">
                    <FileSpreadsheet className="h-4 w-4 text-[var(--color-primary)]" />
                    <span>Drag &amp; drop an ECG file here, or click to browse</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Accepts .csv, .txt, .json (max 5 MB, min 25 numeric samples)
                  </p>
                </div>
              </div>

              {/* Upload Status Feedback */}
              {uploadStatus.state !== 'idle' ? (
                <div
                  role="status"
                  className={cn(
                    'flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs',
                    uploadStatus.state === 'loading' &&
                      'border-blue-200 bg-[var(--color-primary-subtle)]/70 text-blue-900 dark:border-blue-900/60 bg-[var(--bg-surface-2)]/30 dark:text-blue-200',
                    uploadStatus.state === 'success' &&
                      'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200',
                    uploadStatus.state === 'error' &&
                      'border-red-200 bg-red-50/70 text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200'
                  )}
                >
                  {uploadStatus.state === 'loading' ? (
                    <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-[var(--color-primary)]" />
                  ) : uploadStatus.state === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                  )}
                  <div className="flex-1">
                    <p className="font-medium">
                      {uploadStatus.state === 'loading'
                        ? 'Parsing ECG File...'
                        : uploadStatus.state === 'success'
                          ? 'Upload Parsed & Loaded'
                          : 'Upload Validation Error'}
                    </p>
                    {uploadStatus.message ? (
                      <p className="mt-0.5 opacity-90">{uploadStatus.message}</p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadStatus({ state: 'idle' })}
                    aria-label="Dismiss upload message"
                    className="rounded p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Active Recording Metadata Bar */}
          {activeRecording ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-semibold text-[var(--text-main)]">
                  {maskPatientName(activeRecording.patientName, privacyMode)}
                </span>
                <span className="font-mono-clinical text-[var(--text-secondary)]">
                  {maskMrn(activeRecording.patientMrn, privacyMode)}
                </span>
                <Badge variant="cyan">{activeRecording.sourceType}</Badge>
                {activeRecording.fileName ? (
                  <span className="font-mono-clinical text-[11px] text-[var(--text-secondary)]">
                    {activeRecording.fileName}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono-clinical text-[11px] text-[var(--text-secondary)] tabular-nums">
                <span>HR ~{activeRecording.heartRateBpm} bpm</span>
                <span>Dur {formatDuration(activeRecording.durationSec)}</span>
                <span>{activeRecording.sampleRateHz} Hz</span>
                <span>{activeRecording.deviceName}</span>
              </div>
            </div>
          ) : null}

          {/* Interactive ECG Viewer */}
          <ErrorBoundary title="ECG Waveform Viewer failed to render">
            <ECGViewer
              signal={ecgSignal}
              selectedLead={selectedLead}
              availableLeads={
                activeRecording?.availableLeads ?? ['I', 'II', 'III', 'V1', 'V5']
              }
              onLeadChange={setSelectedLead}
              episodes={displayedEpisodes}
              annotations={activeRecording?.annotations ?? []}
              selectedInterval={selectedInterval}
              onIntervalSelect={(interval) => {
                setSelectedInterval(interval);
                if (!interval) setFocusedEpisodeId(null);
              }}
              onAddAnnotation={handleOpenAnnotationComposer}
              height={340}
              title={
                activeRecording
                  ? `${activeRecording.id} · ${maskPatientName(
                      activeRecording.patientName,
                      privacyMode
                    )}`
                  : 'Synthetic ECG Strip'
              }
            />
          </ErrorBoundary>

          {/* Inline Annotation Composer (opens when clicking waveform in Mark mode) */}
          {pendingAnnotation ? (
            <Card className="border-[var(--color-primary)]/40 bg-[var(--color-primary-subtle)]/30 bg-[var(--bg-surface-2)]/15">
              <CardHeader className="pb-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Plus className="h-4 w-4 text-[var(--color-primary)]" />
                    <span>New Clinician Marker (Demo)</span>
                  </CardTitle>
                  <CardDescription>
                    Add a local annotation anchored to the selected waveform coordinate.
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setPendingAnnotation(null)}
                  aria-label="Cancel annotation"
                >
                  <X className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveAnnotation} className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="cyan" className="font-mono-clinical">
                      Lead {pendingAnnotation.lead}
                    </Badge>
                    <Badge variant="primary" className="font-mono-clinical tabular-nums">
                      t = {pendingAnnotation.timeSec.toFixed(2)}s
                    </Badge>
                    <Badge variant="default" className="font-mono-clinical tabular-nums">
                      {pendingAnnotation.amplitudeMv >= 0 ? '+' : ''}
                      {pendingAnnotation.amplitudeMv.toFixed(3)} mV
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                      <span>Marker Label</span>
                      <Input
                        value={pendingAnnotation.label}
                        onChange={(e) =>
                          setPendingAnnotation((prev) =>
                            prev ? { ...prev, label: e.target.value } : null
                          )
                        }
                        placeholder="e.g., Ectopic Beat, ST Elevation, Pause"
                        required
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                      <span>Clinical Note</span>
                      <Textarea
                        value={pendingAnnotation.note}
                        onChange={(e) =>
                          setPendingAnnotation((prev) =>
                            prev ? { ...prev, note: e.target.value } : null
                          )
                        }
                        placeholder="Observation notes for demo strip..."
                        className="min-h-[40px] h-10 py-2"
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPendingAnnotation(null)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm">
                      Save Marker
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {/* Episode Markers & Annotations Card */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Bookmark className="h-4 w-4 text-[#06B6D4]" />
                  <span>Episode Markers &amp; Clinician Annotations</span>
                </CardTitle>
                <CardDescription className="mt-1">
                  Click any detected episode to highlight its time interval on the ECG strip, or
                  use <span className="font-medium text-[var(--text-main)]">Mark</span> mode in
                  the viewer to add annotations.
                </CardDescription>
              </div>
              {selectedInterval ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedInterval(null);
                    setFocusedEpisodeId(null);
                  }}
                >
                  Clear Focus
                </Button>
              ) : null}
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Episode Markers Column */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Detected Episodes ({displayedEpisodes.length})
                  </h4>
                </div>
                {displayedEpisodes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-4 text-xs text-[var(--text-secondary)]">
                    No episode markers on this strip yet. Run simulated AI analysis to populate
                    illustrative segment detections.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {displayedEpisodes.map((ep) => {
                      const isFocused = focusedEpisodeId === ep.id;
                      return (
                        <button
                          key={ep.id}
                          type="button"
                          onClick={() =>
                            handleFocusEpisode(ep.id, ep.startTimeSec, ep.endTimeSec)
                          }
                          className={cn(
                            'w-full rounded-xl border p-3 text-left transition-all cursor-pointer',
                            isFocused
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]/60 ring-1 ring-[var(--color-primary)]/30 bg-[var(--bg-surface-2)]/30'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 hover:border-[var(--color-primary)]/50'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--text-main)]">
                              {ep.label}
                            </span>
                            <RiskBadge level={ep.severity} />
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                            {ep.description}
                          </p>
                          <div className="mt-2 flex items-center justify-between font-mono-clinical text-[11px] text-[var(--color-primary)] tabular-nums">
                            <span>
                              {ep.startTimeSec.toFixed(1)}s – {ep.endTimeSec.toFixed(1)}s
                            </span>
                            <span>{isFocused ? 'Focused on strip' : 'Click to highlight'}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Clinician Annotations Column */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Clinician Annotations ({activeRecording?.annotations.length ?? 0})
                  </h4>
                </div>
                {!activeRecording || activeRecording.annotations.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-4 text-xs text-[var(--text-secondary)]">
                    No annotations placed yet. Switch the viewer mode to{' '}
                    <span className="font-semibold text-[var(--color-primary)]">Mark</span> and click any
                    point on the waveform.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activeRecording.annotations.map((ann) => (
                      <div
                        key={ann.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-main)]">
                            <MapPin className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                            {ann.label}
                          </span>
                          <Badge variant="cyan" className="font-mono-clinical">
                            Lead {ann.lead} · {ann.timeSec.toFixed(2)}s
                          </Badge>
                        </div>
                        <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                          {ann.note}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                          <span>{ann.author}</span>
                          <span className="font-mono-clinical tabular-nums">
                            {ann.amplitudeMv >= 0 ? '+' : ''}
                            {ann.amplitudeMv.toFixed(3)} mV · {formatDateTime(ann.createdAt)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: AI Analysis Simulation Panel */}
        <div className="space-y-5 xl:col-span-4">
          <Card className="sticky top-20">
            <CardHeader className="border-b border-[var(--border-subtle)] pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
                    <span>AI Analysis Simulation</span>
                  </CardTitle>
                  <Badge variant="demo">DEMO / SIMULATED</Badge>
                </div>
                <CardDescription>
                  Frontend-only illustrative rhythm simulation. Does not perform real deep
                  learning inference.
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              {/* Primary Action Button */}
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                disabled={!activeRecording || simulationState.running}
                onClick={() => void handleStartSimulatedAnalysis()}
              >
                {simulationState.running ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{SIMULATION_STEPS[simulationState.stepIndex]}</span>
                  </>
                ) : (
                  <>
                    <Activity className="h-4 w-4" />
                    <span>Start Simulated Analysis</span>
                  </>
                )}
              </Button>

              {/* Multi-step Progress Checklist while running */}
              {simulationState.running ? (
                <div className="space-y-2 rounded-xl border border-blue-200 bg-[var(--color-primary-subtle)]/70 p-3.5 dark:border-blue-900/60 bg-[var(--bg-surface-2)]/30">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--color-primary)]">
                    <span>DEMO PIPELINE SIMULATION</span>
                    <span className="font-mono-clinical tabular-nums">
                      Step {simulationState.stepIndex + 1}/{SIMULATION_STEPS.length}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {SIMULATION_STEPS.map((step, idx) => {
                      const done = idx < simulationState.stepIndex;
                      const current = idx === simulationState.stepIndex;
                      return (
                        <div
                          key={step}
                          className={cn(
                            'flex items-center gap-2 text-xs',
                            done
                              ? 'text-[#16A34A]'
                              : current
                                ? 'font-medium text-[var(--text-main)]'
                                : 'text-[var(--text-secondary)] opacity-60'
                          )}
                        >
                          {done ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          ) : current ? (
                            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--color-primary)]" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{step}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Simulated Result Display */}
              {activeAnalysis ? (
                <div className="space-y-4">
                  {/* Top Classification Summary */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#0891B2]">
                        <FlaskConical className="h-3 w-3" />
                        DEMO / SIMULATED OUTPUT
                      </span>
                      <RiskBadge level={activeAnalysis.riskLevel} />
                    </div>

                    <p className="mt-2 text-base font-semibold text-[var(--text-main)]">
                      {activeAnalysis.predictedClass}
                    </p>

                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          Simulated Confidence
                        </span>
                        <p className="font-mono-clinical text-2xl font-bold text-[var(--color-primary)] tabular-nums">
                          {activeAnalysis.confidenceScore.toFixed(1)}%
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          Analyzed
                        </span>
                        <p className="font-mono-clinical text-[11px] text-[var(--text-main)] tabular-nums">
                          {formatDateTime(activeAnalysis.analyzedAt)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 6-Class Probability Distribution */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Class Probabilities (Simulated)
                      </h4>
                      <span className="font-mono-clinical text-[10px] text-[var(--text-secondary)]">
                        6 Classes
                      </span>
                    </div>
                    <div className="space-y-2">
                      {activeAnalysis.probabilities.map((prob) => (
                        <div key={prob.label} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-medium text-[var(--text-main)]">
                              {prob.label}
                            </span>
                            <span className="font-mono-clinical text-[11px] font-semibold text-[var(--text-main)] tabular-nums">
                              {prob.probability.toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${Math.min(100, Math.max(1.5, prob.probability))}%`,
                                backgroundColor: prob.color,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Simulated ECG Intervals */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Simulated ECG Intervals
                    </h4>
                    <div className="grid grid-cols-5 gap-1.5">
                      {(
                        [
                          { label: 'PR', value: activeAnalysis.intervals.prMs },
                          { label: 'QRS', value: activeAnalysis.intervals.qrsMs },
                          { label: 'QT', value: activeAnalysis.intervals.qtMs },
                          { label: 'QTc', value: activeAnalysis.intervals.qtcMs },
                          { label: 'RR', value: activeAnalysis.intervals.rrMs },
                        ] as const
                      ).map((item) => (
                        <div
                          key={item.label}
                          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 px-2 py-2 text-center"
                        >
                          <div className="text-[10px] font-medium text-[var(--text-secondary)]">
                            {item.label}
                          </div>
                          <div className="mt-0.5 font-mono-clinical text-xs font-semibold text-[var(--text-main)] tabular-nums">
                            {item.value > 0 ? `${item.value} ms` : '0 ms'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Model Info Placeholder Box */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/70 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-[var(--text-main)]">
                      <Cpu className="h-3.5 w-3.5 text-[#06B6D4]" />
                      <span>Model Info (Illustrative)</span>
                    </div>
                    <p className="mt-1 font-medium text-[var(--text-main)]">
                      {activeAnalysis.modelInfo.architecture}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--text-secondary)]">
                      <span className="font-mono-clinical">
                        {activeAnalysis.modelInfo.version}
                      </span>
                      <Badge variant="demo" className="text-[10px]">
                        {activeAnalysis.modelInfo.executionMode}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                      {activeAnalysis.modelInfo.trainingDatasetNote}
                    </p>
                  </div>

                  {/* Generate Demo Report Button */}
                  <Button
                    variant="secondary"
                    size="md"
                    className="w-full"
                    onClick={handleGenerateReport}
                  >
                    <FileHeart className="h-4 w-4" />
                    <span>Generate Demo Report</span>
                  </Button>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 p-5 text-center">
                  <Sparkles className="mx-auto h-6 w-6 text-[#06B6D4]" />
                  <p className="mt-2 text-xs font-medium text-[var(--text-main)]">
                    No simulated analysis run for this strip yet
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Click <span className="font-semibold">Start Simulated Analysis</span> above
                    to generate illustrative rhythm probabilities, intervals, and episode markers.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

