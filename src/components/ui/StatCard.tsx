import type { ReactNode } from 'react';
import { Card } from './Card';

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: ReactNode;
  accent?: boolean;
}

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  accent = false,
}: StatCardProps) {
  return (
    <Card
      padding="sm"
      interactive
      className={
        accent
          ? 'border-cyan-400/35 bg-gradient-to-br from-blue-500/15 to-cyan-500/10'
          : ''
      }
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </span>
        {icon && <span className="text-cyan-400/80">{icon}</span>}
      </div>
      <div className="mt-1.5 text-xl font-bold tracking-tight text-slate-50 tabular-nums">
        {value}
      </div>
      {sublabel && (
        <div className="mt-0.5 text-[11px] text-slate-400">{sublabel}</div>
      )}
    </Card>
  );
}
