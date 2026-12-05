interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  tone?: 'blue' | 'cyan' | 'green' | 'amber' | 'slate';
}

const barColors = {
  blue: 'bg-gradient-to-r from-blue-500 to-cyan-400',
  cyan: 'bg-gradient-to-r from-cyan-400 to-sky-400',
  green: 'bg-gradient-to-r from-emerald-500 to-teal-400',
  amber: 'bg-gradient-to-r from-amber-500 to-orange-400',
  slate: 'bg-slate-400',
};

export function ProgressBar({
  value,
  max = 100,
  label,
  tone = 'blue',
}: ProgressBarProps) {
  const pct =
    max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-white/10"
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ease-out ${barColors[tone]}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
