import { CalendarDays, FileSpreadsheet, Settings, Video } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export function TopHeader() {
  const { pathname } = useLocation();
  const isPlanner = pathname.startsWith('/planner');
  const isLectures = pathname.startsWith('/lectures');

  return (
    <header className="glass-panel sticky top-0 z-30 border-x-0 border-t-0 rounded-none">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-3 sm:px-5">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-cyan-400 md:hidden"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 text-xs font-extrabold text-slate-950">
            JEE
          </div>
          <div className="leading-tight">
            <div className="text-xs font-bold tracking-tight text-slate-50">
              Command Center
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400 whitespace-nowrap">
              2027 Sprint
            </div>
          </div>
        </Link>

        <div className="hidden items-center gap-2 md:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          <span className="text-xs font-medium text-slate-300">
            JEE Main 2027 · Local IndexedDB Workspace
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            to="/planner"
            aria-label="Open JEE Planner"
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
              isPlanner
                ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                : 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <CalendarDays className="h-4 w-4 text-cyan-400" />
            <span className="hidden sm:inline">Planner</span>
          </Link>
          <Link
            to="/lectures"
            aria-label="Open YouTube Lectures"
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
              isLectures
                ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                : 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Video className="h-4 w-4 text-cyan-400" />
            <span className="hidden sm:inline">Lectures</span>
          </Link>
          <Link
            to="/export"
            aria-label="Export report for ChatGPT"
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
              pathname === '/export'
                ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                : 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4 text-cyan-400" />
            <span className="hidden sm:inline">Export</span>
          </Link>
          <Link
            to="/settings"
            aria-label="Settings and Backup"
            className={`inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border transition-colors ${
              pathname === '/settings'
                ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200'
                : 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/10'
            }`}
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
