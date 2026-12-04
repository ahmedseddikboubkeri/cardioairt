import type { ClinicalRiskLevel } from '@/types';

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export function getRiskLabel(risk: ClinicalRiskLevel): string {
  switch (risk) {
    case 'normal':
      return 'Normal';
    case 'warning':
      return 'Warning';
    case 'abnormal':
      return 'Abnormal';
  }
}

export function maskPatientName(name: string, privacyMode: boolean): string {
  if (!privacyMode) return name;
  return name
    .split(' ')
    .map((part) => (part.length <= 1 ? '*' : `${part[0]}${'•'.repeat(Math.min(part.length - 1, 5))}`))
    .join(' ');
}

export function maskMrn(mrn: string, privacyMode: boolean): string {
  if (!privacyMode) return mrn;
  const tail = mrn.slice(-4);
  return `MRN-••••-${tail}`;
}
