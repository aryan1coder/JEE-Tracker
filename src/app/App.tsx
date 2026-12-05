import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { useDatabaseInit } from '../hooks/useDatabase';
import { AppLayout } from './AppLayout';

const StudyTrackerPage = lazy(() =>
  import('../features/study-tracker/StudyTrackerPage').then((m) => ({
    default: m.StudyTrackerPage,
  })),
);
const ChaptersPage = lazy(() =>
  import('../features/chapters/ChaptersPage').then((m) => ({
    default: m.ChaptersPage,
  })),
);
const MockTestsPage = lazy(() =>
  import('../features/mock-tests/MockTestsPage').then((m) => ({
    default: m.MockTestsPage,
  })),
);
const PlannerPage = lazy(() =>
  import('../features/planner/PlannerPage').then((m) => ({
    default: m.PlannerPage,
  })),
);
const AiPlanImportPage = lazy(() =>
  import('../features/planner/AiPlanImportPage').then((m) => ({
    default: m.AiPlanImportPage,
  })),
);
const InsightsPage = lazy(() =>
  import('../features/insights/InsightsPage').then((m) => ({
    default: m.InsightsPage,
  })),
);
const ExportPage = lazy(() =>
  import('../features/export/ExportPage').then((m) => ({
    default: m.ExportPage,
  })),
);
const SettingsPage = lazy(() =>
  import('../features/settings/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
);
const LecturesPage = lazy(() =>
  import('../features/lectures/LecturesPage').then((m) => ({
    default: m.LecturesPage,
  })),
);

import { SkeletonBlock } from '../components/ui/Skeleton';

function RouteLoadingFallback() {
  return (
    <div className="space-y-3 py-4" aria-label="Loading view">
      <SkeletonBlock className="h-24 w-full" />
      <div className="grid grid-cols-2 gap-3">
        <SkeletonBlock className="h-24 w-full" />
        <SkeletonBlock className="h-24 w-full" />
      </div>
      <SkeletonBlock className="h-44 w-full" />
    </div>
  );
}

export function App() {
  const { ready, error } = useDatabaseInit();

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-4">
        <div className="glass-panel max-w-sm rounded-2xl border-rose-400/30 p-5 text-center">
          <h1 className="text-base font-bold text-slate-50">
            Storage Initialization Error
          </h1>
          <p className="mt-2 text-xs text-slate-300">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-4">
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-xs font-extrabold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.4)]">
            JEE
          </div>
          <p className="mt-3 text-xs font-medium text-slate-400">
            Initializing local database...
          </p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <AppLayout>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/planner/import" element={<AiPlanImportPage />} />
            <Route path="/lectures" element={<LecturesPage />} />
            <Route path="/lectures/:lectureId" element={<LecturesPage />} />
            <Route path="/study" element={<StudyTrackerPage />} />
            <Route path="/chapters" element={<ChaptersPage />} />
            <Route path="/mocks" element={<MockTestsPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/export" element={<ExportPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppLayout>
    </BrowserRouter>
  );
}
export default App;
