import * as React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from '@/app/layouts/AppShell';
import { DashboardPage } from '@/pages/Dashboard/DashboardPage';
import { PatientsPage } from '@/pages/Patients/PatientsPage';
import { PatientProfilePage } from '@/pages/PatientProfile/PatientProfilePage';
import { ECGAnalysisPage } from '@/pages/ECGAnalysis/ECGAnalysisPage';
import { InsightsPage } from '@/pages/Insights/InsightsPage';
import { RecordingsPage } from '@/pages/Recordings/RecordingsPage';
import { ReportsPage } from '@/pages/Reports/ReportsPage';
import { SettingsPage } from '@/pages/Settings/SettingsPage';
import { NotFoundPage } from '@/pages/NotFound/NotFoundPage';

const LandingPage = React.lazy(() =>
  import('@/pages/Landing/LandingPage').then((m) => ({ default: m.LandingPage }))
);

function PageFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[var(--bg-app)] p-8 text-sm text-[var(--text-secondary)]">
      Loading…
    </div>
  );
}

/** Redirects to `to`, carrying over the current query string and hash (e.g. /analysis?recordingId=… ). */
function LegacyRedirect({ to }: { to: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
}

/** Preserves the patient id when an old /patients/:id bookmark is redirected to /app/patients/:id. */
function LegacyPatientRedirect() {
  const { pathname, search, hash } = useLocation();
  const id = pathname.split('/')[2];
  return <Navigate to={`${id ? `/app/patients/${id}` : '/app/patients'}${search}${hash}`} replace />;
}

export function AppRouter() {
  return (
    <Routes>
      {/* Welcome / landing page is the default entry point. */}
      <Route
        path="/"
        element={
          <React.Suspense fallback={<PageFallback />}>
            <LandingPage />
          </React.Suspense>
        }
      />
      <Route path="/welcome" element={<Navigate to="/" replace />} />

      {/* Main application */}
      <Route path="/app" element={<AppShell />}>
        <Route index element={<DashboardPage />} />
        <Route path="analyze" element={<ECGAnalysisPage />} />
        <Route path="history" element={<RecordingsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="recordings" element={<RecordingsPage />} />
        <Route path="patients" element={<PatientsPage />} />
        <Route path="patients/:id" element={<PatientProfilePage />} />
        <Route path="insights" element={<InsightsPage />} />
        <Route path="reports" element={<ReportsPage />} />
      </Route>

      {/* Legacy paths from earlier revisions keep working. */}
      <Route path="/dashboard" element={<LegacyRedirect to="/app" />} />
      <Route path="/analysis" element={<LegacyRedirect to="/app/analyze" />} />
      <Route path="/recordings" element={<LegacyRedirect to="/app/history" />} />
      <Route path="/settings" element={<LegacyRedirect to="/app/settings" />} />
      <Route path="/insights" element={<LegacyRedirect to="/app/insights" />} />
      <Route path="/reports" element={<LegacyRedirect to="/app/reports" />} />
      <Route path="/patients" element={<LegacyRedirect to="/app/patients" />} />
      <Route path="/patients/:id" element={<LegacyPatientRedirect />} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
