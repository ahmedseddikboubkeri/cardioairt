import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart2,
  Eye,
  FilterX,
  Search,
  Waves,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import type { ECGLead, ECGRecording, RecordingStatus } from '@/types';
import { DemoBanner } from '@/components/shared/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Input, Select } from '@/components/ui/Input';
import { ECGViewer } from '@/components/ecg/ECGViewer';
import { generateSyntheticECG } from '@/utils/ecgGenerator';
import {
  formatDateTime,
  maskMrn,
  maskPatientName,
} from '@/utils/formatters';

type DateFilterPreset = 'all' | 'today' | 'last7' | 'custom';
type StatusFilter = 'All' | 'Analyzed' | 'Pending Review' | 'Flagged';

function getStatusBadgeVariant(
  status: RecordingStatus
): 'normal' | 'warning' | 'abnormal' | 'default' {
  switch (status) {
    case 'Analyzed':
      return 'normal';
    case 'Pending Review':
      return 'warning';
    case 'Flagged':
      return 'abnormal';
    case 'Archived':
      return 'default';
  }
}

export function RecordingsPage() {
  const navigate = useNavigate();
  const recordings = useAppStore((s) => s.recordings);
  const patients = useAppStore((s) => s.patients);
  const settings = useAppStore((s) => s.settings);

  const [searchQuery, setSearchQuery] = React.useState('');
  const [patientFilter, setPatientFilter] = React.useState<string>('ALL');
  const [dateFilter, setDateFilter] = React.useState<DateFilterPreset>('all');
  const [customDate, setCustomDate] = React.useState<string>('');
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('All');

  // Optional quick waveform preview modal state
  const [previewRecording, setPreviewRecording] = React.useState<ECGRecording | null>(null);
  const [previewLead, setPreviewLead] = React.useState<ECGLead>('II');

  React.useEffect(() => {
    if (previewRecording) {
      setPreviewLead(previewRecording.primaryLead);
    }
  }, [previewRecording]);

  const previewSignal = React.useMemo(() => {
    if (!previewRecording) return null;
    return generateSyntheticECG({
      rhythm: previewRecording.rhythmPattern,
      heartRateBpm: previewRecording.heartRateBpm,
      durationSec: previewRecording.durationSec,
      sampleRateHz: previewRecording.sampleRateHz,
      seedKey: previewRecording.id,
      customPrimaryLeadSamples:
        previewRecording.customLeadSamples?.[previewRecording.primaryLead],
      primaryLead: previewRecording.primaryLead,
    });
  }, [previewRecording]);

  const filteredRecordings = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = new Date();
    const todayDateStr = now.toISOString().slice(0, 10);
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    return recordings
      .filter((rec) => {
        if (patientFilter !== 'ALL' && rec.patientId !== patientFilter) {
          return false;
        }
        if (statusFilter !== 'All' && rec.status !== statusFilter) {
          return false;
        }

        // Date preset filter
        if (dateFilter !== 'all') {
          const recDate = new Date(rec.recordedAt);
          const recDateStr = rec.recordedAt.slice(0, 10);
          if (dateFilter === 'today') {
            if (recDateStr !== todayDateStr) return false;
          } else if (dateFilter === 'last7') {
            const diffMs = now.getTime() - recDate.getTime();
            if (Number.isNaN(recDate.getTime()) || diffMs > sevenDaysMs || diffMs < -86400000) {
              return false;
            }
          } else if (dateFilter === 'custom' && customDate) {
            if (recDateStr !== customDate) return false;
          }
        }

        if (!q) return true;
        return (
          rec.id.toLowerCase().includes(q) ||
          rec.patientName.toLowerCase().includes(q) ||
          rec.patientMrn.toLowerCase().includes(q) ||
          rec.rhythmPattern.toLowerCase().includes(q) ||
          rec.deviceName.toLowerCase().includes(q) ||
          rec.sourceType.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  }, [recordings, searchQuery, patientFilter, statusFilter, dateFilter, customDate]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    patientFilter !== 'ALL' ||
    dateFilter !== 'all' ||
    statusFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setPatientFilter('ALL');
    setDateFilter('all');
    setCustomDate('');
    setStatusFilter('All');
  };

  return (
    <div className="space-y-6">
      <DemoBanner label="DEMO / SIMULATED RECORDINGS — Synthetic multi-lead ECG telemetry library for prototype evaluation." />

      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-main)]">
              ECG Recordings Library
            </h1>
            <Badge variant="demo">SYNTHETIC</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Browse, filter, and inspect synthetic telemetry captures or launch simulated AI rhythm
            analysis.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => navigate('/app/analyze')}
        >
          <Waves className="h-4 w-4" />
          <span>Open ECG Studio</span>
        </Button>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
            {/* Search Text */}
            <div className="relative xl:col-span-4">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, patient, MRN, rhythm, device..."
                aria-label="Search recordings"
                className="pl-9"
              />
            </div>

            {/* Patient Dropdown */}
            <div className="xl:col-span-3">
              <Select
                value={patientFilter}
                onChange={(e) => setPatientFilter(e.target.value)}
                aria-label="Filter by patient"
              >
                <option value="ALL">All Synthetic Patients</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {maskPatientName(p.fullName, settings.privacyMode)} ({maskMrn(p.mrn, settings.privacyMode)})
                  </option>
                ))}
              </Select>
            </div>

            {/* Date Filter */}
            <div className={dateFilter === 'custom' ? 'xl:col-span-2' : 'xl:col-span-3'}>
              <Select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value as DateFilterPreset)}
                aria-label="Filter by date range"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="last7">Last 7 Days</option>
                <option value="custom">Custom Date...</option>
              </Select>
            </div>

            {dateFilter === 'custom' ? (
              <div className="xl:col-span-2">
                <Input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  aria-label="Select custom recording date"
                />
              </div>
            ) : null}

            {/* Status Filter */}
            <div className={dateFilter === 'custom' ? 'xl:col-span-1' : 'xl:col-span-2'}>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                aria-label="Filter by recording status"
              >
                <option value="All">All Statuses</option>
                <option value="Analyzed">Analyzed</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Flagged">Flagged</option>
              </Select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
            <span>
              Showing{' '}
              <span className="font-mono-clinical font-semibold text-[var(--text-main)] tabular-nums">
                {filteredRecordings.length}
              </span>{' '}
              of{' '}
              <span className="font-mono-clinical tabular-nums">{recordings.length}</span>{' '}
              synthetic recordings
            </span>

            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <FilterX className="h-3.5 w-3.5" />
                <span>Reset Filters</span>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Recordings Table */}
      <Card>
        <CardContent className="p-0">
          {filteredRecordings.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <Waves className="h-10 w-10 text-[var(--text-secondary)] opacity-50" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-main)]">
                No recordings match the selected filters
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Adjust your search query, patient selection, date range, or status filter.
              </p>
              {hasActiveFilters ? (
                <Button variant="outline" size="sm" className="mt-4" onClick={resetFilters}>
                  Clear All Filters
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    <th className="px-4 py-3">Recording ID</th>
                    <th className="px-4 py-3">Patient & MRN</th>
                    <th className="px-4 py-3">Recorded At</th>
                    <th className="px-4 py-3">Rhythm Pattern</th>
                    <th className="px-4 py-3 text-right">HR</th>
                    <th className="px-4 py-3 text-right">Duration</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredRecordings.map((rec) => (
                    <tr
                      key={rec.id}
                      className="transition-colors hover:bg-[var(--bg-surface-muted)]/70"
                    >
                      <td className="px-4 py-3.5">
                        <span className="font-mono-clinical text-xs font-semibold text-[var(--color-primary)] dark:text-blue-400">
                          {rec.id}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[var(--text-main)]">
                          {maskPatientName(rec.patientName, settings.privacyMode)}
                        </div>
                        <div className="font-mono-clinical text-[11px] text-[var(--text-secondary)]">
                          {maskMrn(rec.patientMrn, settings.privacyMode)}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)] tabular-nums">
                        {formatDateTime(rec.recordedAt)}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[var(--text-main)]">
                          {rec.rhythmPattern}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {rec.deviceName}
                        </div>
                      </td>

                      <td className="font-mono-clinical px-4 py-3.5 text-right font-semibold text-[var(--text-main)] tabular-nums">
                        {rec.heartRateBpm}{' '}
                        <span className="text-[11px] font-normal text-[var(--text-secondary)]">
                          bpm
                        </span>
                      </td>

                      <td className="font-mono-clinical px-4 py-3.5 text-right text-[var(--text-main)] tabular-nums">
                        {rec.durationSec}s
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge variant="default">{rec.sourceType}</Badge>
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge variant={getStatusBadgeVariant(rec.status)}>
                          {rec.status}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Quick waveform preview"
                            aria-label={`Quick preview for ${rec.id}`}
                            onClick={() => setPreviewRecording(rec)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/analysis?recordingId=${rec.id}`)}
                          >
                            <Activity className="h-3.5 w-3.5" />
                            <span>View Recording</span>
                          </Button>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => navigate(`/analysis?recordingId=${rec.id}&tab=results`)}
                          >
                            <BarChart2 className="h-3.5 w-3.5" />
                            <span>View Analysis</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Waveform Preview Modal */}
      <Dialog
        open={previewRecording !== null}
        onClose={() => setPreviewRecording(null)}
        title={
          previewRecording
            ? `${previewRecording.id} · ${maskPatientName(previewRecording.patientName, settings.privacyMode)}`
            : 'Recording Preview'
        }
        description={
          previewRecording
            ? `SYNTHETIC DEMO STRIP · ${previewRecording.rhythmPattern} · ${previewRecording.heartRateBpm} bpm · ${previewRecording.sampleRateHz} Hz`
            : undefined
        }
        className="max-w-4xl"
      >
        {previewRecording && previewSignal ? (
          <div className="space-y-4">
            <ECGViewer
              signal={previewSignal}
              selectedLead={previewLead}
              availableLeads={previewRecording.availableLeads}
              onLeadChange={setPreviewLead}
              episodes={previewRecording.episodes}
              annotations={previewRecording.annotations}
              height={240}
              title={`Synthetic Lead ${previewLead} Preview`}
              compact
            />

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              <span className="text-xs text-[var(--text-secondary)]">
                Synthetic waveform preview — open ECG Studio for full calipers and annotations.
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const id = previewRecording.id;
                    setPreviewRecording(null);
                    navigate(`/analysis?recordingId=${id}`);
                  }}
                >
                  View Recording
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const id = previewRecording.id;
                    setPreviewRecording(null);
                    navigate(`/analysis?recordingId=${id}&tab=results`);
                  }}
                >
                  View Analysis
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}

