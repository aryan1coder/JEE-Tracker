import { CalendarDays, FileSpreadsheet, Settings, Video } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export function TopHeader() {
  const { pathname } = useLocation();
  const isPlanner = pathname.startsWith('/planner');
  const isLectures = pathname.startsWith('/lectures');

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-3 sm:px-4">
        <Link
          to="/"
          className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
            JEE
          </div>
          <div className="leading-tight">
            <div className="text-xs font-bold tracking-tight text-slate-900 sm:text-sm">
              Command Center
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-blue-600 whitespace-nowrap">
              2027 Sprint
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-1">
          <Link
            to="/planner"
            aria-label="Open JEE Planner"
            className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2 text-xs font-semibold transition-colors ${
              isPlanner
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <CalendarDays className="h-4 w-4 text-blue-600" />
            <span className="hidden sm:inline">Planner</span>
          </Link>
          <Link
            to="/lectures"
            aria-label="Open YouTube Lectures"
            className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2 text-xs font-semibold transition-colors ${
              isLectures
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Video className="h-4 w-4 text-blue-600" />
            <span className="hidden sm:inline">Lectures</span>
          </Link>
          <Link
            to="/export"
            aria-label="Export report for ChatGPT"
            className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2 text-xs font-semibold transition-colors ${
              pathname === '/export'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4 text-blue-600" />
            <span className="hidden sm:inline">Export</span>
          </Link>
          <Link
            to="/settings"
            aria-label="Settings and Backup"
            className={`inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border transition-colors ${
              pathname === '/settings'
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
