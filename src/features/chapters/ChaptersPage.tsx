import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { updateChapterRecord, useChapters } from '../../hooks/useDatabase';
import { isChapterCompletedForProgress } from '../../services/chapterRules';
import { evaluateChapterPriority } from '../../services/priorityEngine';
import {
  CHAPTER_PRIORITIES,
  CHAPTER_STATUSES,
  CLASS_LEVELS,
  SUBJECTS,
  type Chapter,
  type ChapterPriority,
  type ChapterStatus,
  type ClassLevel,
  type Subject,
} from '../../types';
import { formatDisplayDate } from '../../utils/date';
import { ChapterDetailModal } from './ChapterDetailModal';

function statusTone(status: ChapterStatus) {
  switch (status) {
    case 'MASTERED':
      return 'green';
    case 'REVISED':
      return 'blue';
    case 'PRACTICING':
    case 'LEARNING':
      return 'amber';
    default:
      return 'neutral';
  }
}

function priorityTone(priority: ChapterPriority) {
  switch (priority) {
    case 'CRITICAL':
    case 'HIGH':
      return 'rose';
    case 'MEDIUM':
      return 'amber';
    default:
      return 'neutral';
  }
}

export function ChaptersPage() {
  const chapters = useChapters();
  const [subjectFilter, setSubjectFilter] = useState<'ALL' | Subject>('ALL');
  const [classFilter, setClassFilter] = useState<'ALL' | ClassLevel>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ChapterStatus>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | ChapterPriority>(
    'ALL',
  );
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Chapter | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chapters.filter((ch) => {
      if (subjectFilter !== 'ALL' && ch.subject !== subjectFilter) return false;
      if (classFilter !== 'ALL' && ch.classLevel !== classFilter) return false;
      if (statusFilter !== 'ALL' && ch.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && ch.priority !== priorityFilter)
        return false;
      if (q && !ch.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [
    chapters,
    subjectFilter,
    classFilter,
    statusFilter,
    priorityFilter,
    query,
  ]);

  const completedCount = chapters.filter((c) =>
    isChapterCompletedForProgress(c.status),
  ).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-slate-50">
          Chapter Intelligence
        </h1>
        <p className="text-xs text-slate-400">
          Official JEE Main 2027 syllabus · {completedCount}/{chapters.length}{' '}
          revised or mastered
        </p>
      </div>

      {/* Overall Syllabus Bar */}
      <Card padding="sm">
        <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-200">
          <span>Overall Completion</span>
          <span className="tabular-nums text-cyan-300">
            {chapters.length > 0
              ? Math.round((completedCount / chapters.length) * 100)
              : 0}
            %
          </span>
        </div>
        <ProgressBar
          value={completedCount}
          max={chapters.length}
          label="Overall syllabus completion"
        />
      </Card>

      {/* Search & Filters */}
      <Card padding="sm" className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search chapters"
            placeholder="Search chapters (e.g. Electrostatics, GOC)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border border-white/12 bg-slate-950/60 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['ALL', ...SUBJECTS] as const).map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSubjectFilter(subj)}
              className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                subjectFilter === subj
                  ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select
            aria-label="Filter by class"
            value={classFilter}
            onChange={(e) =>
              setClassFilter(e.target.value as 'ALL' | ClassLevel)
            }
            className="min-h-[38px] rounded-lg border border-white/12 bg-slate-950/80 px-2.5 text-xs text-slate-200"
          >
            <option value="ALL">All Classes</option>
            {CLASS_LEVELS.map((cl) => (
              <option key={cl} value={cl}>
                {cl}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | ChapterStatus)
            }
            className="min-h-[38px] rounded-lg border border-white/12 bg-slate-950/80 px-2.5 text-xs text-slate-200"
          >
            <option value="ALL">All Statuses</option>
            {CHAPTER_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as 'ALL' | ChapterPriority)
            }
            className="min-h-[38px] rounded-lg border border-white/12 bg-slate-950/80 px-2.5 text-xs text-slate-200"
          >
            <option value="ALL">All Priorities</option>
            {CHAPTER_PRIORITIES.map((pr) => (
              <option key={pr} value={pr}>
                {pr}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Chapter List */}
      <div className="px-1 text-xs font-medium text-slate-400">
        Showing {filtered.length} chapter(s) — tap any chapter to update status
      </div>

      <div className="space-y-2">
        {filtered.map((ch) => {
          const evalRes = evaluateChapterPriority(ch, chapters);
          const acc = evalRes.pyqAccuracy;

          return (
            <Card key={ch.id} padding="none" interactive>
              <button
                type="button"
                onClick={() => setSelected(ch)}
                className="flex w-full items-start justify-between gap-3 rounded-2xl p-3.5 text-left transition-colors hover:bg-white/5 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="blue">{ch.subject}</Badge>
                    <Badge tone="neutral">{ch.classLevel}</Badge>
                    <Badge tone={priorityTone(evalRes.effectivePriority)}>
                      {evalRes.effectivePriority}
                      {evalRes.isOverridden ? ' (Manual)' : ''}
                    </Badge>
                    {ch.syllabusStatus === 'OUTSIDE_SYLLABUS' && (
                      <Badge tone="amber">Outside Syllabus</Badge>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-slate-100">
                    {ch.name}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {evalRes.reasons[0]}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400 tabular-nums">
                    <span>Confidence: {ch.confidence}/5</span>
                    <span>
                      PYQs: {ch.pyqsCorrect}/{ch.pyqsAttempted}
                      {acc !== null ? ` (${acc}%)` : ''}
                    </span>
                    {ch.lastRevisionDate && (
                      <span>Revised: {formatDisplayDate(ch.lastRevisionDate)}</span>
                    )}
                  </div>
                </div>
                <Badge tone={statusTone(ch.status)} className="shrink-0">
                  {ch.status}
                </Badge>
              </button>
            </Card>
          );
        })}
      </div>

      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.name ?? ''}
        subtitle={
          selected ? `${selected.subject} · ${selected.classLevel}` : undefined
        }
      >
        {selected && (
          <ChapterDetailModal
            chapter={selected}
            allChapters={chapters}
            onClose={() => setSelected(null)}
            onSave={updateChapterRecord}
          />
        )}
      </Modal>
    </div>
  );
}
