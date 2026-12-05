interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  tone?: 'blue' | 'green' | 'amber' | 'slate';
}

const barColors = {
  blue: 'bg-blue-600',
  green: 'bg-emerald-600',
  amber: 'bg-amber-500',
  slate: 'bg-slate-600',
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
      className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${barColors[tone]}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
