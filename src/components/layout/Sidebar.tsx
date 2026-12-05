import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Home,
  Settings,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink } from 'react-router-dom';

const SIDEBAR_ITEMS = [
  { to: '/', label: 'Dashboard', icon: Home, end: true },
  { to: '/planner', label: 'Planner', icon: CalendarDays, end: false },
  { to: '/lectures', label: 'Lectures', icon: Video, end: false },
  { to: '/study', label: 'Study Log', icon: BookOpen, end: true },
  { to: '/chapters', label: 'Chapters', icon: FileText, end: true },
  { to: '/mocks', label: 'Mock Tests', icon: ClipboardCheck, end: true },
  { to: '/insights', label: 'Insights', icon: BarChart3, end: true },
  { to: '/export', label: 'ChatGPT Export', icon: FileSpreadsheet, end: true },
  { to: '/settings', label: 'Settings', icon: Settings, end: true },
] as const;

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      aria-label="Desktop navigation"
      className={`glass-panel sticky top-0 hidden h-dvh shrink-0 flex-col border-y-0 border-l-0 transition-[width] duration-200 md:flex ${
        collapsed ? 'w-[74px]' : 'w-60'
      }`}
    >
      <div
        className={`flex h-16 items-center border-b border-white/10 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
        }`}
      >
        {!collapsed && (
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-xs font-extrabold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.35)]">
              JEE
            </div>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-bold text-slate-50">
                Command Center
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-cyan-400">
                2027 Sprint
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
        {SIDEBAR_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `group relative flex min-h-[42px] items-center gap-3 rounded-xl px-3 text-xs font-semibold transition-all duration-150 ${
                isActive
                  ? 'border border-cyan-400/30 bg-gradient-to-r from-blue-500/20 to-cyan-500/15 text-cyan-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                  : 'border border-transparent text-slate-400 hover:bg-white/6 hover:text-slate-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-cyan-400"
                  />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? 'text-cyan-300'
                      : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                {!collapsed && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {!collapsed && (
        <div className="border-t border-white/10 p-3">
          <div className="glass-subtle rounded-xl px-3 py-2 text-[11px] text-slate-400">
            <div className="font-semibold text-slate-200">Local-First PWA</div>
            <div>IndexedDB · Offline Ready</div>
          </div>
        </div>
      )}
    </aside>
  );
}
