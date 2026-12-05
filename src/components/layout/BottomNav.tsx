import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  Home,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/study', label: 'Study', icon: BookOpen },
  { to: '/chapters', label: 'Chapters', icon: FileText },
  { to: '/mocks', label: 'Mocks', icon: ClipboardCheck },
  { to: '/insights', label: 'Insights', icon: BarChart3 },
] as const;

export function BottomNav() {
  return (
    <nav
      aria-label="Primary navigation"
      className="glass-panel-elevated fixed inset-x-0 bottom-0 z-30 border-x-0 border-b-0 rounded-none pb-safe md:hidden"
    >
      <div className="mx-auto grid max-w-3xl grid-cols-5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-cyan-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-gradient-to-r from-blue-400 to-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.8)]"
                  />
                )}
                <Icon
                  className={`h-5 w-5 ${
                    isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'
                  }`}
                />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
