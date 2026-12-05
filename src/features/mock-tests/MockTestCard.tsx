import { Pencil, Trash2 } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { calculateMockMetrics } from '../../services/mockCalculations';
import type { MockTest } from '../../types';
import { formatDisplayDate } from '../../utils/date';
import { formatDuration } from '../../utils/format';

interface MockTestCardProps {
  mock: MockTest;
  maxScore: number;
  onEdit: (mock: MockTest) => void;
  onDelete: (mock: MockTest) => void;
}

export function MockTestCard({
  mock,
  maxScore,
  onEdit,
  onDelete,
}: MockTestCardProps) {
  const metrics = calculateMockMetrics(mock);

  return (
    <Card padding="sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="blue">{mock.source}</Badge>
            <span className="text-[11px] text-slate-500">
              {formatDisplayDate(mock.date)}
            </span>
          </div>
          <h3 className="mt-1 text-sm font-bold text-slate-900">{mock.name}</h3>
        </div>

        <div className="flex items-center gap-1">
          <div className="mr-1 rounded-xl bg-slate-900 px-2.5 py-1 text-right text-white tabular-nums">
            <span className="text-base font-bold">{mock.totalMarks}</span>
            <span className="text-[10px] text-slate-300">/{maxScore}</span>
          </div>
          <button
            type="button"
            aria-label="Edit mock test"
            onClick={() => onEdit(mock)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Delete mock test"
            onClick={() => onDelete(mock)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2 text-center text-xs tabular-nums">
        <div>
          <div className="text-[10px] font-semibold text-slate-500">Physics</div>
          <div className="font-bold text-slate-900">{mock.physicsMarks}</div>
        </div>
        <div>
          <div className="text-[10px] font-semibold text-slate-500">
            Chemistry
          </div>
          <div className="font-bold text-slate-900">{mock.chemistryMarks}</div>
        </div>
        <div>
          <div className="text-[10px] font-semibold text-slate-500">Maths</div>
          <div className="font-bold text-slate-900">
            {mock.mathematicsMarks}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums">
        <span>
          Accuracy: <strong>{metrics.accuracyPercent}%</strong>
        </span>
        <span>
          Attempt: <strong>{metrics.attemptRatePercent}%</strong>
        </span>
        <span>
          Negatives: <strong className="text-rose-600">-{metrics.negativeMarks}</strong>
        </span>
        <span>
          {mock.correctAnswers}✓ / {mock.incorrectAnswers}✗ /{' '}
          {mock.unattemptedQuestions}–
        </span>
        <span>{formatDuration(mock.timeSpentMinutes)}</span>
      </div>

      {mock.mistakeCategories.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {mock.mistakeCategories.map((cat) => (
            <Badge key={cat} tone="amber">
              {cat}
            </Badge>
          ))}
        </div>
      )}

      {mock.notes && (
        <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
          {mock.notes}
        </p>
      )}
    </Card>
  );
}
