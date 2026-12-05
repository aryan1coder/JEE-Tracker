import type { ReactNode } from 'react';

type Tone = 'neutral' | 'blue' | 'cyan' | 'green' | 'amber' | 'rose';

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-slate-400/12 text-slate-300 border-slate-400/25',
  blue: 'bg-blue-500/15 text-blue-300 border-blue-400/30',
  cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
  green: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  amber: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
  rose: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
};

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
