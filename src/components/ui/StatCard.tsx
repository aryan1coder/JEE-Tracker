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
      className={accent ? 'border-blue-200 bg-blue-50/40' : ''}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      <div className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 tabular-nums">
        {value}
      </div>
      {sublabel && (
        <div className="mt-0.5 text-[11px] text-slate-500">{sublabel}</div>
      )}
    </Card>
  );
}
