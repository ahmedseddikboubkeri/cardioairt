import * as React from 'react';
import {
  Grid3X3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  ECGAnnotation,
  ECGEpisodeMarker,
  ECGLead,
  ECGSignalData,
} from '@/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';
import { useAppStore } from '@/store/useAppStore';

export interface ECGViewerProps {
  signal: ECGSignalData;
  selectedLead: ECGLead;
  availableLeads: ECGLead[];
  onLeadChange: (lead: ECGLead) => void;
  episodes?: ECGEpisodeMarker[];
  annotations?: ECGAnnotation[];
  onAddAnnotation?: (annotation: { timeSec: number; amplitudeMv: number; lead: ECGLead }) => void;
  selectedInterval?: { startSec: number; endSec: number } | null;
  onIntervalSelect?: (interval: { startSec: number; endSec: number } | null) => void;
  height?: number;
  title?: string;
  compact?: boolean;
}

export function ECGViewer({
  signal,
  selectedLead,
  availableLeads,
  onLeadChange,
  episodes = [],
  annotations = [],
  onAddAnnotation,
  selectedInterval,
  onIntervalSelect,
  height = 320,
  title = 'Synthetic ECG Strip',
  compact = false,
}: ECGViewerProps) {
  const settings = useAppStore((s) => s.settings);
  const isDark = settings.theme === 'dark';

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const [containerWidth, setContainerWidth] = React.useState(820);
  const [showGrid, setShowGrid] = React.useState(settings.showGridByDefault);
  const [speedMmPerSec, setSpeedMmPerSec] = React.useState<12.5 | 25 | 50>(
    settings.defaultSweepSpeed
  );
  const [gainMmPerMv, setGainMmPerMv] = React.useState<5 | 10 | 20>(settings.defaultGain);
  const [zoomFactor, setZoomFactor] = React.useState(1);
  const [panStartSec, setPanStartSec] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [playheadSec, setPlayheadSec] = React.useState(0);
  const [interactionMode, setInteractionMode] = React.useState<'pan' | 'select' | 'annotate'>('pan');

  // Drag state
  const dragRef = React.useRef<{
    active: boolean;
    startX: number;
    initialPanSec: number;
    selectStartSec: number;
  }>({ active: false, startX: 0, initialPanSec: 0, selectStartSec: 0 });

  const [hoverInfo, setHoverInfo] = React.useState<{
    timeSec: number;
    amplitudeMv: number;
    x: number;
    y: number;
  } | null>(null);

  // Visible window duration based on speed + zoom
  const baseWindowSec = React.useMemo(() => {
    // At 25 mm/s show ~5.0s on standard screen; 50 mm/s zooms time 2x; 12.5 mm/s shows 10s
    const speedAdjusted = (25 / speedMmPerSec) * 5.0;
    return Math.max(1.2, Math.min(signal.durationSec, speedAdjusted / zoomFactor));
  }, [speedMmPerSec, zoomFactor, signal.durationSec]);

  const maxPanStart = Math.max(0, signal.durationSec - baseWindowSec);

  React.useEffect(() => {
    setPanStartSec((prev) => Math.max(0, Math.min(prev, maxPanStart)));
  }, [maxPanStart]);

  // Observe container resize
  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      setContainerWidth(Math.max(300, el.clientWidth));
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Playback simulation RAF loop
  React.useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dtSec = (now - lastTime) / 1000;
      lastTime = now;

      setPlayheadSec((prev) => {
        const next = prev + dtSec;
        const wrapped = next >= signal.durationSec ? 0 : next;
        // Auto-follow playhead if outside current window
        setPanStartSec((curPan) => {
          if (wrapped < curPan || wrapped > curPan + baseWindowSec) {
            return Math.max(0, Math.min(maxPanStart, wrapped - baseWindowSec * 0.2));
          }
          return curPan;
        });
        return wrapped;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, signal.durationSec, baseWindowSec, maxPanStart]);

  const samples = signal.leads[selectedLead] ?? signal.leads.II ?? [];
  const sampleRateHz = signal.sampleRateHz;

  const PADDING_LEFT = 48;
  const PADDING_RIGHT = 14;
  const PADDING_TOP = 18;
  const PADDING_BOTTOM = 28;
  const plotWidth = Math.max(120, containerWidth - PADDING_LEFT - PADDING_RIGHT);
  const plotHeight = Math.max(120, height - PADDING_TOP - PADDING_BOTTOM);

  const mvRange = 20 / gainMmPerMv; // At 10 mm/mV, show ±2.0 mV

  const timeToX = React.useCallback(
    (t: number) => PADDING_LEFT + ((t - panStartSec) / baseWindowSec) * plotWidth,
    [panStartSec, baseWindowSec, plotWidth]
  );

  const xToTime = React.useCallback(
    (x: number) => panStartSec + ((x - PADDING_LEFT) / plotWidth) * baseWindowSec,
    [panStartSec, baseWindowSec, plotWidth]
  );

  const mvToY = React.useCallback(
    (mv: number) => PADDING_TOP + plotHeight / 2 - (mv / mvRange) * (plotHeight / 2),
    [plotHeight, mvRange]
  );

  // Canvas draw loop with HiDPI scaling + min-max peak-preserving decimation
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(containerWidth * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background surface
    ctx.fillStyle = isDark ? '#0B1220' : '#FFFFFF';
    ctx.fillRect(0, 0, containerWidth, height);

    // Clip plot area
    ctx.save();
    ctx.beginPath();
    ctx.rect(PADDING_LEFT, PADDING_TOP, plotWidth, plotHeight);
    ctx.clip();

    // 1. ECG Paper Grid (Minor = 40ms / 0.1mV, Major = 200ms / 0.5mV)
    if (showGrid) {
      const minorTimeStep = 0.04;
      const majorTimeStep = 0.2;
      const minorMvStep = 0.1;
      const majorMvStep = 0.5;

      const firstMinorT = Math.floor(panStartSec / minorTimeStep) * minorTimeStep;
      const endT = panStartSec + baseWindowSec;

      // Minor vertical
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.07)' : 'rgba(244, 63, 94, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let t = firstMinorT; t <= endT; t += minorTimeStep) {
        const x = Math.round(timeToX(t)) + 0.5;
        ctx.moveTo(x, PADDING_TOP);
        ctx.lineTo(x, PADDING_TOP + plotHeight);
      }
      for (let mv = -Math.floor(mvRange / minorMvStep) * minorMvStep; mv <= mvRange; mv += minorMvStep) {
        const y = Math.round(mvToY(mv)) + 0.5;
        ctx.moveTo(PADDING_LEFT, y);
        ctx.lineTo(PADDING_LEFT + plotWidth, y);
      }
      ctx.stroke();

      // Major vertical & horizontal
      const firstMajorT = Math.floor(panStartSec / majorTimeStep) * majorTimeStep;
      ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.18)' : 'rgba(225, 29, 72, 0.24)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let t = firstMajorT; t <= endT; t += majorTimeStep) {
        const x = Math.round(timeToX(t)) + 0.5;
        ctx.moveTo(x, PADDING_TOP);
        ctx.lineTo(x, PADDING_TOP + plotHeight);
      }
      for (let mv = -Math.floor(mvRange / majorMvStep) * majorMvStep; mv <= mvRange; mv += majorMvStep) {
        const y = Math.round(mvToY(mv)) + 0.5;
        ctx.moveTo(PADDING_LEFT, y);
        ctx.lineTo(PADDING_LEFT + plotWidth, y);
      }
      ctx.stroke();
    }

    // 2. Baseline zero line
    const zeroY = mvToY(0);
    ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(100, 116, 139, 0.25)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(PADDING_LEFT, zeroY);
    ctx.lineTo(PADDING_LEFT + plotWidth, zeroY);
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Episode Highlights
    for (const ep of episodes) {
      if (ep.endTimeSec < panStartSec || ep.startTimeSec > panStartSec + baseWindowSec) continue;
      const x1 = Math.max(PADDING_LEFT, timeToX(ep.startTimeSec));
      const x2 = Math.min(PADDING_LEFT + plotWidth, timeToX(ep.endTimeSec));
      ctx.fillStyle =
        ep.severity === 'abnormal'
          ? 'rgba(220, 38, 38, 0.10)'
          : ep.severity === 'warning'
            ? 'rgba(245, 158, 11, 0.11)'
            : 'rgba(22, 163, 74, 0.08)';
      ctx.fillRect(x1, PADDING_TOP, Math.max(2, x2 - x1), plotHeight);

      ctx.fillStyle =
        ep.severity === 'abnormal' ? '#DC2626' : ep.severity === 'warning' ? '#D97706' : '#16A34A';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillText(ep.label, x1 + 4, PADDING_TOP + 12);
    }

    // 4. Selected Interval Highlight
    if (selectedInterval) {
      const sX = timeToX(selectedInterval.startSec);
      const eX = timeToX(selectedInterval.endSec);
      const left = Math.min(sX, eX);
      const w = Math.abs(eX - sX);
      ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
      ctx.fillRect(left, PADDING_TOP, w, plotHeight);
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left, PADDING_TOP, w, plotHeight);
    }

    // 5. Calibration Pulse (1 mV square pulse on left edge when near t=0)
    if (panStartSec < 0.35) {
      const calX = timeToX(panStartSec) + 8;
      const baseCalY = mvToY(0);
      const topCalY = mvToY(1.0);
      ctx.strokeStyle = '#06B6D4';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(calX, baseCalY);
      ctx.lineTo(calX + 4, baseCalY);
      ctx.lineTo(calX + 4, topCalY);
      ctx.lineTo(calX + 16, topCalY);
      ctx.lineTo(calX + 16, baseCalY);
      ctx.lineTo(calX + 20, baseCalY);
      ctx.stroke();
    }

    // 6. Peak-Preserving Decimated ECG Waveform
    if (samples.length > 1) {
      const startSample = Math.max(0, Math.floor(panStartSec * sampleRateHz));
      const endSample = Math.min(
        samples.length - 1,
        Math.ceil((panStartSec + baseWindowSec) * sampleRateHz)
      );
      const visibleSampleCount = endSample - startSample + 1;

      ctx.strokeStyle = isDark ? '#22D3EE' : '#14213D';
      ctx.lineWidth = 1.75;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();

      if (visibleSampleCount <= plotWidth * 1.5) {
        // Direct high-resolution draw
        for (let i = startSample; i <= endSample; i++) {
          const t = i / sampleRateHz;
          const x = timeToX(t);
          const y = mvToY(samples[i] ?? 0);
          if (i === startSample) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      } else {
        // Min-max vertical extrema per pixel column to preserve narrow R-peaks
        const samplesPerPx = visibleSampleCount / plotWidth;
        for (let px = 0; px < plotWidth; px++) {
          const bStart = startSample + Math.floor(px * samplesPerPx);
          const bEnd = Math.min(
            endSample,
            startSample + Math.floor((px + 1) * samplesPerPx)
          );
          let minVal = Infinity;
          let maxVal = -Infinity;
          for (let j = bStart; j <= bEnd; j++) {
            const v = samples[j] ?? 0;
            if (v < minVal) minVal = v;
            if (v > maxVal) maxVal = v;
          }
          const x = PADDING_LEFT + px;
          const yMin = mvToY(maxVal);
          const yMax = mvToY(minVal);
          if (px === 0) ctx.moveTo(x, yMin);
          ctx.lineTo(x, yMin);
          ctx.lineTo(x, yMax);
        }
      }
      ctx.stroke();
    }

    // 7. User Annotations
    for (const ann of annotations) {
      if (ann.lead !== selectedLead) continue;
      if (ann.timeSec < panStartSec || ann.timeSec > panStartSec + baseWindowSec) continue;
      const ax = timeToX(ann.timeSec);
      const ay = mvToY(ann.amplitudeMv);
      ctx.fillStyle = '#2563EB';
      ctx.beginPath();
      ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = isDark ? '#93C5FD' : '#1E40AF';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillText(ann.label, ax + 7, Math.max(PADDING_TOP + 12, ay - 6));
    }

    // 8. Playback Cursor
    if (isPlaying || playheadSec > 0) {
      const px = timeToX(playheadSec);
      if (px >= PADDING_LEFT && px <= PADDING_LEFT + plotWidth) {
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px, PADDING_TOP);
        ctx.lineTo(px, PADDING_TOP + plotHeight);
        ctx.stroke();
      }
    }

    ctx.restore();

    // 9. Amplitude Axis (Y)
    ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const yTicks = [-1.0, -0.5, 0, 0.5, 1.0];
    for (const tick of yTicks) {
      if (Math.abs(tick) > mvRange * 0.95) continue;
      const y = mvToY(tick);
      ctx.fillText(`${tick > 0 ? '+' : ''}${tick.toFixed(1)}`, PADDING_LEFT - 6, y);
    }

    // 10. Time Axis (X)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const timeStep = baseWindowSec <= 2.5 ? 0.2 : baseWindowSec <= 6 ? 0.5 : 1.0;
    const firstTick = Math.ceil(panStartSec / timeStep) * timeStep;
    for (let t = firstTick; t <= panStartSec + baseWindowSec; t += timeStep) {
      const x = timeToX(t);
      ctx.fillText(`${t.toFixed(1)}s`, x, PADDING_TOP + plotHeight + 8);
    }

    // Plot Border
    ctx.strokeStyle = isDark ? '#1E293B' : '#E8EDF4';
    ctx.lineWidth = 1;
    ctx.strokeRect(PADDING_LEFT, PADDING_TOP, plotWidth, plotHeight);
  }, [
    containerWidth,
    height,
    isDark,
    showGrid,
    panStartSec,
    baseWindowSec,
    plotWidth,
    plotHeight,
    mvRange,
    samples,
    sampleRateHz,
    episodes,
    annotations,
    selectedLead,
    selectedInterval,
    isPlaying,
    playheadSec,
    timeToX,
    mvToY,
  ]);

  const getLocalCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x } = getLocalCoords(e);
    if (x < PADDING_LEFT || x > PADDING_LEFT + plotWidth) return;
    const clickedTime = Math.max(0, Math.min(signal.durationSec, xToTime(x)));

    if (interactionMode === 'annotate' && onAddAnnotation) {
      const sampleIdx = Math.min(samples.length - 1, Math.max(0, Math.round(clickedTime * sampleRateHz)));
      const amp = samples[sampleIdx] ?? 0;
      onAddAnnotation({
        timeSec: Number(clickedTime.toFixed(2)),
        amplitudeMv: Number(amp.toFixed(3)),
        lead: selectedLead,
      });
      return;
    }

    dragRef.current = {
      active: true,
      startX: x,
      initialPanSec: panStartSec,
      selectStartSec: clickedTime,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getLocalCoords(e);
    if (x >= PADDING_LEFT && x <= PADDING_LEFT + plotWidth && y >= PADDING_TOP && y <= PADDING_TOP + plotHeight) {
      const t = Math.max(0, Math.min(signal.durationSec, xToTime(x)));
      const idx = Math.min(samples.length - 1, Math.max(0, Math.round(t * sampleRateHz)));
      setHoverInfo({
        timeSec: t,
        amplitudeMv: samples[idx] ?? 0,
        x,
        y,
      });
    } else {
      setHoverInfo(null);
    }

    if (!dragRef.current.active) return;

    if (interactionMode === 'select' && onIntervalSelect) {
      const curTime = Math.max(0, Math.min(signal.durationSec, xToTime(x)));
      const startSec = Math.min(dragRef.current.selectStartSec, curTime);
      const endSec = Math.max(dragRef.current.selectStartSec, curTime);
      if (endSec - startSec >= 0.05) {
        onIntervalSelect({
          startSec: Number(startSec.toFixed(2)),
          endSec: Number(endSec.toFixed(2)),
        });
      }
    } else if (interactionMode === 'pan') {
      const dx = x - dragRef.current.startX;
      const dt = (dx / plotWidth) * baseWindowSec;
      const nextPan = Math.max(0, Math.min(maxPanStart, dragRef.current.initialPanSec - dt));
      setPanStartSec(nextPan);
    }
  };

  const handleMouseUp = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (Math.abs(e.deltaY) < 4) return;
    e.preventDefault();
    setZoomFactor((prev) => {
      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      return Math.max(0.6, Math.min(4, Number((prev * factor).toFixed(2))));
    });
  };

  const resetView = () => {
    setZoomFactor(1);
    setPanStartSec(0);
    setSpeedMmPerSec(25);
    setGainMmPerMv(10);
    setPlayheadSec(0);
    setIsPlaying(false);
    onIntervalSelect?.(null);
  };

  const intervalDeltaMs = selectedInterval
    ? Math.round((selectedInterval.endSec - selectedInterval.startSec) * 1000)
    : null;
  const intervalBpm =
    intervalDeltaMs && intervalDeltaMs > 120 ? Math.round(60000 / intervalDeltaMs) : null;

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs">
      {/* Header & Controls */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-[var(--text-main)]">{title}</span>
          <Badge variant="cyan" className="font-mono-clinical">
            Lead {selectedLead}
          </Badge>
          <Badge variant="demo">Synthetic Signal · {sampleRateHz} Hz</Badge>
          {intervalDeltaMs ? (
            <Badge variant="primary" className="font-mono-clinical">
              Î”t {intervalDeltaMs} ms{intervalBpm ? ` (${intervalBpm} bpm)` : ''}
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Mode Toggle */}
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setInteractionMode('pan')}
              className={cn(
                'rounded-md px-2 py-1 font-medium cursor-pointer',
                interactionMode === 'pan'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              )}
            >
              Pan
            </button>
            {onIntervalSelect ? (
              <button
                type="button"
                onClick={() => setInteractionMode('select')}
                className={cn(
                  'rounded-md px-2 py-1 font-medium cursor-pointer',
                  interactionMode === 'select'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                )}
              >
                Interval
              </button>
            ) : null}
            {onAddAnnotation ? (
              <button
                type="button"
                onClick={() => setInteractionMode('annotate')}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium cursor-pointer',
                  interactionMode === 'annotate'
                    ? 'bg-[var(--bg-surface)] text-[var(--color-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                )}
              >
                <Plus className="h-3 w-3" />
                Mark
              </button>
            ) : null}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause ECG playback' : 'Play ECG simulation'}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={() => setZoomFactor((z) => Math.min(4, Number((z * 1.25).toFixed(2))))}
            aria-label="Zoom in ECG"
            title="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setZoomFactor((z) => Math.max(0.6, Number((z * 0.8).toFixed(2))))}
            aria-label="Zoom out ECG"
            title="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setShowGrid((g) => !g)}
            aria-label="Toggle ECG paper grid"
            title="Toggle grid"
          >
            <Grid3X3 className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={resetView}
            aria-label="Reset ECG zoom and view"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Lead Selector & Calibration Bar */}
      {!compact ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-y border-[var(--border-subtle)] py-2">
          <div className="flex flex-wrap items-center gap-1">
            {availableLeads.map((lead) => (
              <button
                key={lead}
                type="button"
                onClick={() => onLeadChange(lead)}
                className={cn(
                  'rounded-md px-2 py-1 font-mono-clinical text-xs font-medium transition-colors cursor-pointer',
                  lead === selectedLead
                    ? 'bg-[var(--color-primary-subtle)] text-white'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-main)]'
                )}
              >
                {lead}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
            <label className="flex items-center gap-1.5">
              <span>Speed:</span>
              <select
                value={speedMmPerSec}
                onChange={(e) => setSpeedMmPerSec(Number(e.target.value) as 12.5 | 25 | 50)}
                aria-label="ECG sweep speed"
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono-clinical text-xs text-[var(--text-main)]"
              >
                <option value={12.5}>12.5 mm/s</option>
                <option value={25}>25 mm/s</option>
                <option value={50}>50 mm/s</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5">
              <span>Gain:</span>
              <select
                value={gainMmPerMv}
                onChange={(e) => setGainMmPerMv(Number(e.target.value) as 5 | 10 | 20)}
                aria-label="ECG voltage gain"
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono-clinical text-xs text-[var(--text-main)]"
              >
                <option value={5}>5 mm/mV</option>
                <option value={10}>10 mm/mV</option>
                <option value={20}>20 mm/mV</option>
              </select>
            </label>
            <span className="font-mono-clinical text-[11px]">
              Zoom: {zoomFactor.toFixed(2)}x
            </span>
          </div>
        </div>
      ) : null}

      {/* Canvas Viewport */}
      <div ref={containerRef} className="relative w-full select-none">
        <canvas
          ref={canvasRef}
          style={{ width: '100%', height: `${height}px` }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            handleMouseUp();
            setHoverInfo(null);
          }}
          onWheel={handleWheel}
          className={cn(
            'block rounded-xl',
            interactionMode === 'pan'
              ? 'cursor-grab active:cursor-grabbing'
              : interactionMode === 'annotate'
                ? 'cursor-crosshair'
                : 'cursor-col-resize'
          )}
        />

        {hoverInfo ? (
          <div className="pointer-events-none absolute top-3 right-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2.5 py-1 font-mono-clinical text-[11px] text-[var(--text-main)] shadow-sm">
            t = {hoverInfo.timeSec.toFixed(2)}s · {hoverInfo.amplitudeMv >= 0 ? '+' : ''}
            {hoverInfo.amplitudeMv.toFixed(3)} mV
          </div>
        ) : null}
      </div>

      {/* Time Navigation Scrubber */}
      <div className="mt-2.5 flex items-center gap-3 text-xs text-[var(--text-secondary)]">
        <span className="font-mono-clinical text-[11px]">
          {panStartSec.toFixed(1)}s – {(panStartSec + baseWindowSec).toFixed(1)}s
        </span>
        <input
          type="range"
          min={0}
          max={maxPanStart}
          step={0.05}
          value={panStartSec}
          disabled={maxPanStart <= 0}
          onChange={(e) => setPanStartSec(Number(e.target.value))}
          aria-label="Pan ECG timeline"
          className="h-1.5 flex-1 accent-[#2563EB] cursor-pointer disabled:opacity-40"
        />
        <span className="font-mono-clinical text-[11px]">
          Total {signal.durationSec.toFixed(1)}s
        </span>
      </div>
    </div>
  );
}

