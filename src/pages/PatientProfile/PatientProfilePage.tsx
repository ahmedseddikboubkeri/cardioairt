import * as React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Clock,
  HeartPulse,
  Pill,
  ShieldAlert,
  Stethoscope,
  Thermometer,
  Waves,
  Wind,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ECGViewer } from '@/components/ecg/ECGViewer';
import { DemoBanner } from '@/components/shared/DemoBanner';
import { RiskBadge } from '@/components/shared/RiskBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { useAppStore } from '@/store/useAppStore';
import type { ECGLead } from '@/types';
import { cn } from '@/utils/cn';
import { generateSyntheticECG } from '@/utils/ecgGenerator';
import {
  formatDateTime,
  formatDuration,
  formatShortDate,
  maskMrn,
  maskPatientName,
} from '@/utils/formatters';

const EPISODE_BADGE_VARIANT: Record<'normal' | 'warning' | 'abnormal', 'normal' | 'warning' | 'abnormal'> = {
  normal: 'normal',
  warning: 'warning',
  abnormal: 'abnormal',
};

const HISTORY_STATUS_VARIANT: Record<'Active' | 'Managed' | 'Resolved', 'warning' | 'primary' | 'normal'> = {
  Active: 'warning',
  Managed: 'primary',
  Resolved: 'normal',
};

export function PatientProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const patients = useAppStore((s) => s.patients);
  const recordings = useAppStore((s) => s.recordings);
  const analyses = useAppStore((s) => s.analyses);
  const settings = useAppStore((s) => s.settings);

  const isDark = settings.theme === 'dark';

  const patient = React.useMemo(
    () => patients.find((p) => p.id === id),
    [patients, id]
  );

  const patientRecordings = React.useMemo(() => {
    if (!patient) return [];
    return [...recordings]
      .filter((r) => r.patientId === patient.id)
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  }, [recordings, patient]);

  const [selectedRecordingId, setSelectedRecordingId] = React.useState<string | null>(null);
  const [selectedLead, setSelectedLead] = React.useState<ECGLead>('II');
  const [selectedInterval, setSelectedInterval] = React.useState<{
    startSec: number;
    endSec: number;
  } | null>(null);

  const activeRecording = React.useMemo(() => {
    if (patientRecordings.length === 0) return undefined;
    return (
      patientRecordings.find((r) => r.id === selectedRecordingId) ??
      patientRecordings[0]
    );
  }, [patientRecordings, selectedRecordingId]);

  React.useEffect(() => {
    if (!activeRecording) return;
    setSelectedLead(activeRecording.primaryLead);
    setSelectedInterval(null);
  }, [activeRecording?.id, activeRecording?.primaryLead]);

  const activeAnalysis = React.useMemo(() => {
    if (!activeRecording) return undefined;
    return analyses.find((a) => a.recordingId === activeRecording.id);
  }, [analyses, activeRecording]);

  const activeSignal = React.useMemo(() => {
    if (!activeRecording) return null;
    const customSamples = activeRecording.customLeadSamples?.[activeRecording.primaryLead];
    return generateSyntheticECG({
      rhythm: activeRecording.rhythmPattern,
      heartRateBpm: activeRecording.heartRateBpm,
      durationSec: activeRecording.durationSec,
      sampleRateHz: activeRecording.sampleRateHz,
      seedKey: activeRecording.id,
      customPrimaryLeadSamples: customSamples,
      primaryLead: activeRecording.primaryLead,
    });
  }, [activeRecording]);

  if (!patient) {
    return (
      <div className="space-y-4">
        <Link
          to="/app/patients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Patients</span>
        </Link>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <ShieldAlert className="h-10 w-10 text-[var(--text-secondary)]" />
            <h1 className="mt-3 text-lg font-semibold text-[var(--text-main)]">
              Patient Not Found
            </h1>
            <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
              No synthetic patient profile matched ID <span className="font-mono-clinical">{id ?? 'unknown'}</span>.
            </p>
            <Button variant="primary" className="mt-5" onClick={() => navigate('/app/patients')}>
              Return to Patient Cohort
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const latestRecording = patientRecordings[0];
  const analyzeTargetUrl = latestRecording
    ? `/app/analyze?recordingId=${encodeURIComponent(latestRecording.id)}`
    : '/app/analyze';

  const gridStroke = isDark ? '#1E293B' : '#E8EDF4';
  const axisTickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle: React.CSSProperties = {
    backgroundColor: isDark ? '#111827' : '#FFFFFF',
    borderColor: isDark ? '#1E293B' : '#E8EDF4',
    borderRadius: '0.75rem',
    color: isDark ? '#F1F5F9' : '#172033',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb + Demo Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/app/patients"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--color-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Patients</span>
        </Link>
        <DemoBanner compact />
      </div>

      {/* Persistent Patient Header Banner */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-[var(--text-main)]">
                  {maskPatientName(patient.fullName, settings.privacyMode)}
                </h1>
                <RiskBadge level={patient.riskLevel} />
                <Badge variant="default" className="font-mono-clinical">
                  {maskMrn(patient.mrn, settings.privacyMode)}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[var(--text-secondary)]">
                <span className="tabular-nums">
                  <strong className="font-medium text-[var(--text-main)]">
                    {patient.age} yrs · {patient.sex}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  DOB: {formatShortDate(patient.dateOfBirth)}
                </span>
                <span>{patient.department}</span>
                <span className="inline-flex items-center gap-1.5">
                  <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                  {patient.attendingPhysician}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Primary Dx:
                </span>
                <span className="text-xs font-semibold text-[var(--text-main)]">
                  {patient.primaryDiagnosis}
                </span>
                <span className="text-[var(--border-subtle)]">|</span>
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Allergies:
                </span>
                {patient.allergies.map((allergy) => {
                  const isNone = allergy.toLowerCase().includes('none');
                  return (
                    <Badge
                      key={allergy}
                      variant={isNone ? 'default' : 'abnormal'}
                      className="text-[11px]"
                    >
                      {!isNone ? <AlertTriangle className="h-3 w-3" aria-hidden="true" /> : null}
                      <span>{allergy}</span>
                    </Badge>
                  );
                })}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <Link to={analyzeTargetUrl}>
                <Button variant="primary" size="md">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {latestRecording ? 'Analyze Latest ECG' : 'Open ECG Analyzer'}
                  </span>
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vitals Strip */}
      <section aria-label="Patient vitals">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
            Latest Synthetic Vitals
          </h2>
          <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Recorded {formatDateTime(patient.vitals.recordedAt)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <VitalTile
            label="Heart Rate"
            value={String(patient.vitals.heartRateBpm)}
            unit="bpm"
            icon={<HeartPulse className="h-4 w-4 text-[#DC2626]" />}
            alert={patient.vitals.heartRateBpm > 120 || patient.vitals.heartRateBpm < 50}
          />
          <VitalTile
            label="Blood Pressure"
            value={patient.vitals.bloodPressure}
            unit="mmHg"
            icon={<Activity className="h-4 w-4 text-[var(--color-primary)]" />}
          />
          <VitalTile
            label="SpO2"
            value={String(patient.vitals.spo2Percent)}
            unit="%"
            icon={<Wind className="h-4 w-4 text-[#06B6D4]" />}
            alert={patient.vitals.spo2Percent < 92}
          />
          <VitalTile
            label="Resp. Rate"
            value={String(patient.vitals.respiratoryRate)}
            unit="/min"
            icon={<Waves className="h-4 w-4 text-[#16A34A]" />}
          />
          <VitalTile
            label="Temperature"
            value={patient.vitals.temperatureC.toFixed(1)}
            unit="°C"
            icon={<Thermometer className="h-4 w-4 text-[#F59E0B]" />}
            className="col-span-2 sm:col-span-1"
          />
        </div>
      </section>

      {/* ECG Recording Overview + Recording History + Embedded Compact ECGViewer */}
      <section aria-label="ECG recording preview and history" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recording History & Episode Timeline */}
        <div className="space-y-5 lg:col-span-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Recording History</CardTitle>
                <CardDescription className="mt-1">
                  Select a synthetic strip to preview in the ECG viewer
                </CardDescription>
              </div>
              <Badge variant="primary" className="tabular-nums">
                {patientRecordings.length}
              </Badge>
            </CardHeader>
            <CardContent>
              {patientRecordings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-5 text-center">
                  <p className="text-xs font-medium text-[var(--text-main)]">
                    No ECG strips linked yet
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Upload or run a preset recording in the ECG Analyzer.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {patientRecordings.map((rec) => {
                    const isSelected = activeRecording?.id === rec.id;
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => setSelectedRecordingId(rec.id)}
                        className={cn(
                          'w-full rounded-xl border p-3 text-left transition-all cursor-pointer',
                          isSelected
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-subtle)]/60 shadow-xs bg-[var(--bg-surface-2)]/30'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 hover:border-[var(--color-primary)]/40'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-clinical text-xs font-semibold text-[var(--text-main)]">
                            {rec.id}
                          </span>
                          <Badge
                            variant={
                              rec.status === 'Flagged'
                                ? 'abnormal'
                                : rec.status === 'Analyzed'
                                  ? 'normal'
                                  : 'default'
                            }
                          >
                            {rec.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs font-medium text-[var(--text-main)]">
                          {rec.rhythmPattern}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)] tabular-nums">
                          <span>{formatDateTime(rec.recordedAt)}</span>
                          <span className="font-mono-clinical font-medium text-[var(--text-main)]">
                            {rec.heartRateBpm} bpm · {formatDuration(rec.durationSec)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Episode Timeline */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Episode Timeline</CardTitle>
                <CardDescription className="mt-1">
                  Simulated marker windows — click an episode to highlight on strip
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {!activeRecording || activeRecording.episodes.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  No marked episodes for the selected recording.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {activeRecording.episodes.map((ep) => {
                    const isHighlighted =
                      selectedInterval?.startSec === ep.startTimeSec &&
                      selectedInterval?.endSec === ep.endTimeSec;
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() =>
                          setSelectedInterval(
                            isHighlighted
                              ? null
                              : { startSec: ep.startTimeSec, endSec: ep.endTimeSec }
                          )
                        }
                        className={cn(
                          'w-full rounded-xl border p-3 text-left transition-colors cursor-pointer',
                          isHighlighted
                            ? 'border-[#06B6D4] bg-cyan-50/60 dark:bg-cyan-950/30'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/40 hover:border-[#06B6D4]/50'
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant={EPISODE_BADGE_VARIANT[ep.severity]}>
                            {ep.label}
                          </Badge>
                          <span className="font-mono-clinical text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                            {ep.startTimeSec.toFixed(1)}s – {ep.endTimeSec.toFixed(1)}s
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                          {ep.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ECG Recording Overview + Embedded Compact ECGViewer */}
        <div className="space-y-4 lg:col-span-8">
          {activeRecording && activeSignal ? (
            <>
              <Card>
                <CardHeader className="flex-wrap">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle>ECG Recording Overview</CardTitle>
                      <Badge variant="demo">SYNTHETIC WAVEFORM</Badge>
                    </div>
                    <CardDescription className="mt-1">
                      {activeRecording.deviceName} · {activeRecording.sourceType}
                    </CardDescription>
                  </div>
                  <Link
                    to={`/analysis?recordingId=${encodeURIComponent(activeRecording.id)}`}
                  >
                    <Button variant="outline" size="sm">
                      Open Full Analyzer
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3">
                      <p className="text-[11px] font-medium text-[var(--text-secondary)] uppercase">
                        Pattern (Demo)
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[var(--text-main)]">
                        {activeRecording.rhythmPattern}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3">
                      <p className="text-[11px] font-medium text-[var(--text-secondary)] uppercase">
                        Mean HR
                      </p>
                      <p className="mt-1 font-mono-clinical text-sm font-bold text-[var(--text-main)] tabular-nums">
                        {activeRecording.heartRateBpm} bpm
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3">
                      <p className="text-[11px] font-medium text-[var(--text-secondary)] uppercase">
                        Duration / Rate
                      </p>
                      <p className="mt-1 font-mono-clinical text-sm font-semibold text-[var(--text-main)] tabular-nums">
                        {activeRecording.durationSec}s · {activeRecording.sampleRateHz} Hz
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3">
                      <p className="text-[11px] font-medium text-[var(--text-secondary)] uppercase">
                        AI Confidence
                      </p>
                      <p className="mt-1 font-mono-clinical text-sm font-semibold text-[var(--text-main)] tabular-nums">
                        {activeAnalysis
                          ? `${activeAnalysis.confidenceScore.toFixed(1)}% (Demo)`
                          : 'Pending'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <ECGViewer
                signal={activeSignal}
                selectedLead={selectedLead}
                availableLeads={activeRecording.availableLeads}
                onLeadChange={setSelectedLead}
                episodes={activeRecording.episodes}
                annotations={activeRecording.annotations}
                selectedInterval={selectedInterval}
                onIntervalSelect={setSelectedInterval}
                height={260}
                title={`${activeRecording.id} · Lead ${selectedLead} (Synthetic Demo)`}
                compact
              />
            </>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Waves className="h-10 w-10 text-[var(--text-secondary)]" />
                <h3 className="mt-3 text-base font-semibold text-[var(--text-main)]">
                  No ECG Recording Selected
                </h3>
                <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
                  This synthetic patient does not have an ECG recording yet. Open the ECG Analyzer to load a preset or CSV strip.
                </p>
                <Link to="/app/analyze" className="mt-4">
                  <Button variant="primary" size="sm">
                    Launch ECG Analyzer
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      {/* Bottom 2-Column Grid: Heart Rate Trend Chart & Medical History / Medications */}
      <section aria-label="Heart rate trend and medical history" className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Heart Rate Trend Chart */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex-wrap">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle>Heart Rate Trend</CardTitle>
                <Badge variant="demo">7-DAY DEMO</Badge>
              </div>
              <CardDescription className="mt-1">
                Monitored BPM vs Resting BPM baseline across recent telemetry days
              </CardDescription>
            </div>
            <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-primary)]" />
                BPM
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#06B6D4]" />
                Resting BPM
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={patient.heartRateHistory}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: axisTickColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: axisTickColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="bpm"
                    name="Monitored BPM"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#2563EB' }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="restingBpm"
                    name="Resting BPM"
                    stroke="#06B6D4"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3, fill: '#06B6D4' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Medical History & Current Medications */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <div>
              <CardTitle>Medical History &amp; Medications</CardTitle>
              <CardDescription className="mt-1">
                Synthetic clinical background and active pharmacotherapy
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Current Medications */}
            <div>
              <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                <Pill className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                <span>Current Medications</span>
              </h3>
              {patient.medications.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">None listed.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {patient.medications.map((med) => (
                    <Badge key={med} variant="cyan" className="px-3 py-1 text-xs">
                      {med}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Medical History */}
            <div>
              <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
                Clinical History
              </h3>
              {patient.medicalHistory.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No medical history entries.</p>
              ) : (
                <div className="space-y-2.5">
                  {patient.medicalHistory.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--text-main)]">
                          {entry.condition}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-clinical text-[11px] text-[var(--text-secondary)]">
                            {formatShortDate(entry.date)}
                          </span>
                          <Badge variant={HISTORY_STATUS_VARIANT[entry.status]}>
                            {entry.status}
                          </Badge>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{entry.notes}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

interface VitalTileProps {
  label: string;
  value: string;
  unit: string;
  icon: React.ReactNode;
  alert?: boolean;
  className?: string;
}

function VitalTile({ label, value, unit, icon, alert = false, className }: VitalTileProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border bg-[var(--bg-surface)] p-4 shadow-xs',
        alert
          ? 'border-[#DC2626]/40 bg-red-50/40 dark:bg-red-950/20'
          : 'border-[var(--border-subtle)]',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
        {icon}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span
          className={cn(
            'font-mono-clinical text-xl font-bold tabular-nums',
            alert ? 'text-[#DC2626]' : 'text-[var(--text-main)]'
          )}
        >
          {value}
        </span>
        <span className="text-xs text-[var(--text-secondary)]">{unit}</span>
      </div>
    </div>
  );
}

