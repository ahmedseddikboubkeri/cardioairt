import * as React from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  FlaskConical,
  Info,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '@/store/useAppStore';
import {
  INSIGHTS_ACTIVITY_TREND,
  INSIGHTS_CLASSIFICATION_STATS,
  INSIGHTS_CONFIDENCE_DISTRIBUTION,
} from '@/data/dashboard';
import {
  ILLUSTRATIVE_CONFUSION_MATRIX,
  ILLUSTRATIVE_CONFUSION_MATRIX_LABELS,
} from '@/data/analyses';
import type { ConfusionMatrixCell, RhythmPattern } from '@/types';
import { DemoBanner } from '@/components/shared/DemoBanner';
import { Badge } from '@/components/ui/Badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { cn } from '@/utils/cn';

const RHYTHM_COLORS: Record<RhythmPattern, string> = {
  'Normal Sinus Rhythm': '#22D3A5',
  'Sinus Tachycardia': '#16C7B2',
  'Atrial Fibrillation': '#E9A23B',
  'Premature Ventricular Contraction (PVC)': '#60A5FA',
  'ST-Segment Elevation': '#F05252',
  'Ventricular Tachycardia': '#C0392B',
};

const SHORT_RHYTHM_LABELS: Record<RhythmPattern, string> = {
  'Normal Sinus Rhythm': 'Normal Sinus',
  'Sinus Tachycardia': 'Sinus Tach',
  'Atrial Fibrillation': 'AFib',
  'Premature Ventricular Contraction (PVC)': 'PVC',
  'ST-Segment Elevation': 'ST-Elev',
  'Ventricular Tachycardia': 'VTach',
};

export function InsightsPage() {
  const analyses = useAppStore((s) => s.analyses);
  const settings = useAppStore((s) => s.settings);
  const isDark = settings.theme === 'dark';

  const [selectedCell, setSelectedCell] = React.useState<ConfusionMatrixCell | null>(
    ILLUSTRATIVE_CONFUSION_MATRIX[0] ?? null
  );
  const [hoveredCell, setHoveredCell] = React.useState<ConfusionMatrixCell | null>(null);

  // Prediction distribution computed live from store analyses grouped by predictedClass
  const predictionDistribution = React.useMemo(() => {
    const counts = new Map<RhythmPattern, number>();
    for (const analysis of analyses) {
      counts.set(analysis.predictedClass, (counts.get(analysis.predictedClass) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([rhythm, count]) => ({
        rhythm,
        shortLabel: SHORT_RHYTHM_LABELS[rhythm] ?? rhythm,
        count,
        color: RHYTHM_COLORS[rhythm] ?? '#2563EB',
      }))
      .sort((a, b) => b.count - a.count);
  }, [analyses]);

  // Summary metrics derived from illustrative classification stats & confusion matrix
  const summaryStats = React.useMemo(() => {
    const totalSupport = INSIGHTS_CLASSIFICATION_STATS.reduce((acc, s) => acc + s.support, 0);
    const macroF1 =
      INSIGHTS_CLASSIFICATION_STATS.length > 0
        ? INSIGHTS_CLASSIFICATION_STATS.reduce((acc, s) => acc + s.f1Score, 0) /
          INSIGHTS_CLASSIFICATION_STATS.length
        : 0;
    const totalCorrect = ILLUSTRATIVE_CONFUSION_MATRIX.filter(
      (c) => c.actual === c.predicted
    ).reduce((acc, c) => acc + c.count, 0);
    const matrixTotal = ILLUSTRATIVE_CONFUSION_MATRIX.reduce((acc, c) => acc + c.count, 0);
    const overallAccuracy = matrixTotal > 0 ? (totalCorrect / matrixTotal) * 100 : 0;
    const avgConfidence =
      analyses.length > 0
        ? analyses.reduce((acc, a) => acc + a.confidenceScore, 0) / analyses.length
        : 0;

    return {
      totalSupport,
      macroF1,
      overallAccuracy,
      avgConfidence,
    };
  }, [analyses]);

  // Build quick lookup & row totals for the 5x5 confusion matrix
  const matrixLookup = React.useMemo(() => {
    const map = new Map<string, ConfusionMatrixCell>();
    const rowTotals = new Map<string, number>();

    for (const cell of ILLUSTRATIVE_CONFUSION_MATRIX) {
      map.set(`${cell.actual}__${cell.predicted}`, cell);
      rowTotals.set(cell.actual, (rowTotals.get(cell.actual) ?? 0) + cell.count);
    }

    return { map, rowTotals };
  }, []);

  const activeCell = hoveredCell ?? selectedCell;
  const activeRowTotal = activeCell ? matrixLookup.rowTotals.get(activeCell.actual) ?? 0 : 0;
  const activeCellPct =
    activeCell && activeRowTotal > 0 ? ((activeCell.count / activeRowTotal) * 100).toFixed(1) : '0.0';

  const axisTickColor = isDark ? '#94A3B8' : '#64748B';
  const gridStrokeColor = isDark ? '#1E293B' : '#E8EDF4';
  const tooltipStyle: React.CSSProperties = {
    backgroundColor: isDark ? '#111827' : '#FFFFFF',
    borderColor: isDark ? '#1E293B' : '#E8EDF4',
    borderRadius: '0.75rem',
    fontSize: '12px',
    color: isDark ? '#F1F5F9' : '#172033',
  };

  return (
    <div className="space-y-6">
      {/* Top Demo Banner */}
      <DemoBanner label="DEMO DATA — Illustrative deep-learning evaluation metrics for frontend prototype demonstration only." />

      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-main)]">
              AI Insights & Model Telemetry
            </h1>
            <Badge variant="demo">DEMO DATA</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Illustrative classification distributions, confidence calibration, and simulated
            evaluation benchmarks.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
          <FlaskConical className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
          <span className="font-medium text-[var(--text-main)]">CardioNet-1D ResNet</span>
          <span className="font-mono-clinical text-[var(--text-secondary)]">v2.4-demo</span>
        </div>
      </div>

      {/* Illustrative KPI Summary Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Illustrative Accuracy
              </span>
              <Badge variant="demo">DEMO DATA</Badge>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono-clinical text-2xl font-bold text-[var(--text-main)] tabular-nums">
                {summaryStats.overallAccuracy.toFixed(1)}%
              </span>
              <span className="text-xs text-[#16A34A]">5-class benchmark</span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Derived from illustrative confusion matrix
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Macro F1-Score
              </span>
              <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono-clinical text-2xl font-bold text-[var(--text-main)] tabular-nums">
                {summaryStats.macroF1.toFixed(1)}%
              </span>
              <span className="text-xs text-[var(--text-secondary)]">DEMO</span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Across {INSIGHTS_CLASSIFICATION_STATS.length} synthetic rhythm classes
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Session Analyses
              </span>
              <Activity className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono-clinical text-2xl font-bold text-[var(--text-main)] tabular-nums">
                {analyses.length}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">simulated runs</span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Mean confidence{' '}
              <span className="font-mono-clinical tabular-nums">
                {summaryStats.avgConfidence.toFixed(1)}%
              </span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Benchmark Support
              </span>
              <BarChart3 className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono-clinical text-2xl font-bold text-[var(--text-main)] tabular-nums">
                {summaryStats.totalSupport.toLocaleString()}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">synthetic strips</span>
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Illustrative validation dataset only
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row: Prediction Distribution + Confidence Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Prediction Distribution (live from analyses in store) */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Prediction Distribution (Session Store)</CardTitle>
              <CardDescription>
                Live breakdown of {analyses.length} simulated analyses grouped by predicted rhythm
                class
              </CardDescription>
            </div>
            <Badge variant="demo">DEMO DATA</Badge>
          </CardHeader>
          <CardContent>
            {predictionDistribution.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                No simulated analyses available in current session.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={predictionDistribution}
                    margin={{ top: 12, right: 16, left: -12, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fill: axisTickColor, fontSize: 11 }}
                      axisLine={{ stroke: gridStrokeColor }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: axisTickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value: number) => [`${value} analyses`, 'Count (Simulated)']}
                      labelFormatter={(_, payload) => {
                        const first = payload?.[0]?.payload as
                          | { rhythm?: string }
                          | undefined;
                        return first?.rhythm ?? '';
                      }}
                    />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={48}>
                      {predictionDistribution.map((entry) => (
                        <Cell key={entry.rhythm} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Confidence Distribution */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Confidence Score Distribution</CardTitle>
              <CardDescription>
                Illustrative confidence calibration buckets across prototype evaluation runs
              </CardDescription>
            </div>
            <Badge variant="demo">DEMO DATA</Badge>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={INSIGHTS_CONFIDENCE_DISTRIBUTION}
                  margin={{ top: 12, right: 16, left: -8, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                  <XAxis
                    dataKey="bucket"
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    axisLine={{ stroke: gridStrokeColor }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value: number) => [`${value} predictions`, 'Illustrative Count']}
                  />
                  <Bar dataKey="count" fill="#2563EB" radius={[8, 8, 0, 0]} maxBarSize={48}>
                    {INSIGHTS_CONFIDENCE_DISTRIBUTION.map((entry, idx) => (
                      <Cell
                        key={entry.bucket}
                        fill={idx >= 3 ? '#2563EB' : idx === 2 ? '#06B6D4' : '#94A3B8'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analysis Activity Trend AreaChart */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Simulated Analysis Activity Trend</CardTitle>
            <CardDescription>
              Weekly prototype throughput comparing total simulated analyses vs flagged findings
            </CardDescription>
          </div>
          <Badge variant="demo">DEMO DATA</Badge>
        </CardHeader>
        <CardContent>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={INSIGHTS_ACTIVITY_TREND}
                margin={{ top: 12, right: 20, left: -8, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="insightsAnalysesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="insightsFlaggedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#DC2626" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#DC2626" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fill: axisTickColor, fontSize: 12 }}
                  axisLine={{ stroke: gridStrokeColor }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisTickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="analyses"
                  name="Total Analyses (Demo)"
                  stroke="#2563EB"
                  strokeWidth={2.2}
                  fill="url(#insightsAnalysesGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="flagged"
                  name="Flagged Rhythms (Demo)"
                  stroke="#DC2626"
                  strokeWidth={2.2}
                  fill="url(#insightsFlaggedGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Model Performance Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[var(--text-main)]">
            Model Performance Benchmarks
          </h2>
          <Badge variant="demo">DEMO DATA</Badge>
        </div>
        <span className="text-xs text-[var(--text-secondary)]">
          Static illustrative metrics — no live clinical validation or inference
        </span>
      </div>

      {/* Classification Statistics + 5x5 Confusion Matrix */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Classification Statistics Table */}
        <Card className="xl:col-span-6">
          <CardHeader>
            <div>
              <CardTitle>Classification Statistics</CardTitle>
              <CardDescription>
                Per-class precision, recall, F1-score, and synthetic support counts
              </CardDescription>
            </div>
            <Badge variant="demo">DEMO DATA</Badge>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    <th className="py-2.5 pr-3">Class</th>
                    <th className="px-3 py-2.5 text-right">Precision</th>
                    <th className="px-3 py-2.5 text-right">Recall</th>
                    <th className="px-3 py-2.5 text-right">F1-Score</th>
                    <th className="py-2.5 pl-3 text-right">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {INSIGHTS_CLASSIFICATION_STATS.map((row) => (
                    <tr
                      key={row.className}
                      className="transition-colors hover:bg-[var(--bg-surface-muted)]"
                    >
                      <td className="py-3 pr-3 font-medium text-[var(--text-main)]">
                        {row.className}
                      </td>
                      <td className="font-mono-clinical px-3 py-3 text-right text-[var(--text-main)] tabular-nums">
                        {row.precision.toFixed(1)}%
                      </td>
                      <td className="font-mono-clinical px-3 py-3 text-right text-[var(--text-main)] tabular-nums">
                        {row.recall.toFixed(1)}%
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <div className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-slate-200 sm:block dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-[var(--color-primary-subtle)]"
                              style={{ width: `${Math.min(100, row.f1Score)}%` }}
                            />
                          </div>
                          <span className="font-mono-clinical font-semibold text-[var(--color-primary)] tabular-nums dark:text-blue-400">
                            {row.f1Score.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="font-mono-clinical py-3 pl-3 text-right text-[var(--text-secondary)] tabular-nums">
                        {row.support}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 text-xs font-semibold">
                    <td className="py-2.5 pr-3 text-[var(--text-main)]">Macro Avg / Total</td>
                    <td className="font-mono-clinical px-3 py-2.5 text-right tabular-nums text-[var(--text-main)]">
                      {(
                        INSIGHTS_CLASSIFICATION_STATS.reduce((a, b) => a + b.precision, 0) /
                        Math.max(1, INSIGHTS_CLASSIFICATION_STATS.length)
                      ).toFixed(1)}
                      %
                    </td>
                    <td className="font-mono-clinical px-3 py-2.5 text-right tabular-nums text-[var(--text-main)]">
                      {(
                        INSIGHTS_CLASSIFICATION_STATS.reduce((a, b) => a + b.recall, 0) /
                        Math.max(1, INSIGHTS_CLASSIFICATION_STATS.length)
                      ).toFixed(1)}
                      %
                    </td>
                    <td className="font-mono-clinical px-3 py-2.5 text-right tabular-nums text-[var(--color-primary)] dark:text-blue-400">
                      {summaryStats.macroF1.toFixed(1)}%
                    </td>
                    <td className="font-mono-clinical py-2.5 pl-3 text-right tabular-nums text-[var(--text-main)]">
                      {summaryStats.totalSupport}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Illustrative 5x5 Confusion Matrix */}
        <Card className="xl:col-span-6">
          <CardHeader>
            <div>
              <CardTitle>Confusion Matrix (5×5)</CardTitle>
              <CardDescription>
                Hover or click any cell to inspect predicted vs actual breakdown
              </CardDescription>
            </div>
            <Badge variant="demo">ILLUSTRATIVE DEMO DATA</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto">
              <div className="min-w-[440px]">
                <div className="mb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Predicted Class
                </div>

                <div className="grid grid-cols-[96px_repeat(5,minmax(0,1fr))] items-center gap-1.5">
                  {/* Top-left corner */}
                  <div className="pr-2 text-right text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Actual ↓
                  </div>

                  {/* Column headers */}
                  {ILLUSTRATIVE_CONFUSION_MATRIX_LABELS.map((predLabel) => (
                    <div
                      key={`col-${predLabel}`}
                      className="truncate px-1 text-center text-[11px] font-semibold text-[var(--text-main)]"
                    >
                      {predLabel}
                    </div>
                  ))}

                  {/* Rows */}
                  {ILLUSTRATIVE_CONFUSION_MATRIX_LABELS.map((actualLabel) => {
                    const rowTotal = matrixLookup.rowTotals.get(actualLabel) ?? 1;
                    return (
                      <React.Fragment key={`row-${actualLabel}`}>
                        <div className="truncate pr-2 text-right text-[11px] font-semibold text-[var(--text-main)]">
                          {actualLabel}
                        </div>

                        {ILLUSTRATIVE_CONFUSION_MATRIX_LABELS.map((predLabel) => {
                          const cell = matrixLookup.map.get(`${actualLabel}__${predLabel}`) ?? {
                            actual: actualLabel,
                            predicted: predLabel,
                            count: 0,
                          };
                          const isDiag = actualLabel === predLabel;
                          const ratio = rowTotal > 0 ? cell.count / rowTotal : 0;
                          const isSelected =
                            selectedCell?.actual === cell.actual &&
                            selectedCell?.predicted === cell.predicted;
                          const isHovered =
                            hoveredCell?.actual === cell.actual &&
                            hoveredCell?.predicted === cell.predicted;

                          // Heatmap fill intensity
                          const bgStyle: React.CSSProperties = isDiag
                            ? {
                                backgroundColor: `rgba(37, 99, 235, ${Math.max(0.18, Math.min(0.92, ratio))})`,
                                color: ratio > 0.45 ? '#FFFFFF' : isDark ? '#F1F5F9' : '#172033',
                              }
                            : cell.count > 0
                              ? {
                                  backgroundColor: `rgba(220, 38, 38, ${Math.max(0.08, Math.min(0.45, ratio * 3.5))})`,
                                  color: isDark ? '#F1F5F9' : '#172033',
                                }
                              : {
                                  backgroundColor: isDark
                                    ? 'rgba(30, 41, 59, 0.45)'
                                    : 'rgba(248, 250, 252, 0.9)',
                                  color: isDark ? '#64748B' : '#94A3B8',
                                };

                          return (
                            <button
                              key={`${actualLabel}-${predLabel}`}
                              type="button"
                              style={bgStyle}
                              onClick={() => setSelectedCell(cell)}
                              onMouseEnter={() => setHoveredCell(cell)}
                              onMouseLeave={() => setHoveredCell(null)}
                              aria-label={`Actual ${cell.actual}, Predicted ${cell.predicted}: ${cell.count} samples (${(ratio * 100).toFixed(1)}%)`}
                              className={cn(
                                'flex h-12 flex-col items-center justify-center rounded-lg border text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]',
                                isSelected || isHovered
                                  ? 'border-[#06B6D4] ring-2 ring-[#06B6D4]/40 scale-[1.02]'
                                  : 'border-[var(--border-subtle)]'
                              )}
                            >
                              <span className="font-mono-clinical text-xs font-bold tabular-nums">
                                {cell.count}
                              </span>
                              <span className="font-mono-clinical text-[10px] opacity-85 tabular-nums">
                                {(ratio * 100).toFixed(0)}%
                              </span>
                            </button>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Selected / Hovered Cell Breakdown Panel */}
            {activeCell ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5 text-xs">
                <div className="flex items-start gap-2.5">
                  {activeCell.actual === activeCell.predicted ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[var(--text-main)]">
                        Actual: {activeCell.actual}
                      </span>
                      <span className="text-[var(--text-secondary)]">→</span>
                      <span className="font-semibold text-[var(--text-main)]">
                        Predicted: {activeCell.predicted}
                      </span>
                      <Badge
                        variant={activeCell.actual === activeCell.predicted ? 'normal' : 'warning'}
                      >
                        {activeCell.actual === activeCell.predicted
                          ? 'Correct Classification'
                          : 'Misclassification'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      <span className="font-mono-clinical font-semibold text-[var(--text-main)] tabular-nums">
                        {activeCell.count}
                      </span>{' '}
                      of{' '}
                      <span className="font-mono-clinical tabular-nums">{activeRowTotal}</span>{' '}
                      actual {activeCell.actual} strips (
                      <span className="font-mono-clinical font-semibold text-[var(--color-primary)] tabular-nums dark:text-blue-400">
                        {activeCellPct}%
                      </span>
                      ) — ILLUSTRATIVE DEMO DATA
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


