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

function RouteLoadingFallback() {
  return (
    <div className="py-12 text-center text-xs font-medium text-slate-500">
      Loading view...
    </div>
  );
}

export function App() {
  const { ready, error } = useDatabaseInit();

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f8fafc] p-4">
        <div className="max-w-sm rounded-2xl border border-rose-200 bg-white p-5 text-center shadow-sm">
          <h1 className="text-base font-bold text-slate-900">
            Storage Initialization Error
          </h1>
          <p className="mt-2 text-xs text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f8fafc] p-4">
        <div className="text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
            JEE
          </div>
          <p className="mt-2.5 text-xs font-medium text-slate-500">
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
