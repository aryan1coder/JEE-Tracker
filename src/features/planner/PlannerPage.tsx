import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Play,
  Plus,
  SkipForward,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { ProgressBar } from '../../components/ui/ProgressBar';
import {
  completePlannedTaskRecord,
  deletePlannedTaskRecord,
  reschedulePlannedTaskRecord,
  savePlannedTaskRecord,
  skipPlannedTaskRecord,
  startPlannedTaskRecord,
  useChapters,
  useMockTests,
  usePlannedDays,
  usePlannedTasks,
  useProfile,
  useStudySessions,
} from '../../hooks/useDatabase';
import { generateAdaptiveRecommendations } from '../../services/adaptivePlanner';
import {
  checkDayCapacityWarning,
  getBacklogTasks,
  getDayCompletionMetrics,
} from '../../services/plannerService';
import {
  PREP_PHASES,
  PREP_PHASE_LABELS,
  SUBJECTS,
  type PlannedTask,
  type PlannedTaskStatus,
  type PrepPhase,
  type Subject,
} from '../../types';
import {
  formatDisplayDate,
  formatShortDate,
  getDateRangeList,
  getTodayIsoDate,
} from '../../utils/date';
import { formatDuration } from '../../utils/format';
import { PlannedTaskModal } from './PlannedTaskModal';

type PlannerViewMode = 'daily' | 'calendar' | 'weekly' | 'subjects' | 'backlog';

function statusBadgeTone(status: PlannedTaskStatus) {
  switch (status) {
    case 'COMPLETED':
      return 'green';
    case 'IN_PROGRESS':
      return 'blue';
    case 'RESCHEDULED':
      return 'amber';
    case 'SKIPPED':
      return 'neutral';
    default:
      return 'neutral';
  }
}

function subjectBadgeTone(subject: Subject) {
  switch (subject) {
    case 'Physics':
      return 'blue';
    case 'Chemistry':
      return 'green';
    case 'Mathematics':
      return 'amber';
  }
}

export function PlannerPage() {
  const profile = useProfile();
  const chapters = useChapters();
  const studySessions = useStudySessions();
  const mockTests = useMockTests();
  const allTasks = usePlannedTasks();
  const plannedDays = usePlannedDays();

  const todayIso = getTodayIsoDate();
  const defaultSelectedDate =
    todayIso >= profile.prepStartDate && todayIso <= profile.prepEndDate
      ? todayIso
      : (allTasks[0]?.date ?? profile.prepStartDate);

  const [viewMode, setViewMode] = useState<PlannerViewMode>('daily');
  const [selectedDate, setSelectedDate] = useState(defaultSelectedDate);
  const [phaseFilter, setPhaseFilter] = useState<'ALL' | PrepPhase>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<'ALL' | Subject>('ALL');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<PlannedTask | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<PlannedTask | null>(
    null,
  );
  const [rescheduleDate, setRescheduleDate] = useState(todayIso);
  const [skipTarget, setSkipTarget] = useState<PlannedTask | null>(null);
  const [skipReason, setSkipReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PlannedTask | null>(null);

  const dayMetaMap = useMemo(
    () => new Map(plannedDays.map((d) => [d.date, d])),
    [plannedDays],
  );

  const capacityMinutes = profile.dailyCapacityMinutes ?? 360;

  const filteredAllTasks = useMemo(() => {
    return allTasks.filter((t) => {
      if (subjectFilter !== 'ALL' && t.subject !== subjectFilter) return false;
      if (phaseFilter !== 'ALL') {
        const meta = dayMetaMap.get(t.date);
        if (meta?.phase !== phaseFilter) return false;
      }
      return true;
    });
  }, [allTasks, subjectFilter, phaseFilter, dayMetaMap]);

  const backlogTasks = useMemo(
    () => getBacklogTasks(filteredAllTasks, todayIso),
    [filteredAllTasks, todayIso],
  );

  const timelineDates = useMemo(() => {
    const endDate =
      profile.examDate && profile.examDate > profile.prepEndDate
        ? profile.examDate
        : profile.prepEndDate;
    const range = getDateRangeList(profile.prepStartDate, endDate);
    const taskDates = filteredAllTasks.map((t) => t.date);
    return Array.from(new Set([...range, ...taskDates])).sort();
  }, [
    profile.prepStartDate,
    profile.prepEndDate,
    profile.examDate,
    filteredAllTasks,
  ]);

  const dayTasks = useMemo(
    () => filteredAllTasks.filter((t) => t.date === selectedDate),
    [filteredAllTasks, selectedDate],
  );

  const dayMeta = dayMetaMap.get(selectedDate);
  const dayMetrics = getDayCompletionMetrics(dayTasks);
  const dayCapacity = checkDayCapacityWarning(
    allTasks,
    selectedDate,
    capacityMinutes,
  );

  const rescheduleCapacityWarning = rescheduleTarget
    ? checkDayCapacityWarning(
        allTasks,
        rescheduleDate,
        capacityMinutes,
        rescheduleTarget.durationMinutes,
      )
    : null;

  const shiftDate = (offset: number) => {
    const idx = timelineDates.indexOf(selectedDate);
    if (idx === -1) return;
    const nextIdx = idx + offset;
    if (nextIdx >= 0 && nextIdx < timelineDates.length) {
      setSelectedDate(timelineDates[nextIdx]);
    }
  };

  const renderTaskCard = (task: PlannedTask) => {
    const isCompleted = task.status === 'COMPLETED';
    const isSkipped = task.status === 'SKIPPED';

    return (
      <Card key={task.id} padding="sm">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={subjectBadgeTone(task.subject)}>{task.subject}</Badge>
              <Badge tone="neutral">{task.taskType}</Badge>
              <Badge tone={statusBadgeTone(task.status)}>{task.status}</Badge>
              {task.rescheduleCount > 0 && (
                <Badge tone="amber">
                  Rescheduled {task.rescheduleCount}×
                </Badge>
              )}
            </div>

            <h3
              className={`mt-1.5 text-sm font-bold ${
                isCompleted
                  ? 'text-slate-500 line-through'
                  : isSkipped
                    ? 'text-slate-500 line-through'
                    : 'text-slate-100'
              }`}
            >
              {task.title}
            </h3>
            <div className="mt-0.5 text-xs font-medium text-slate-300">
              {task.chapterName}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatDuration(task.durationMinutes)}
              </span>
              {task.targetQuestions > 0 && (
                <span>Target: {task.targetQuestions} Qs</span>
              )}
              <span>Priority: {task.priority}</span>
              {task.originalDate !== task.date && (
                <span>Orig: {formatShortDate(task.originalDate)}</span>
              )}
            </div>

            {task.description && (
              <p className="mt-1.5 text-xs text-slate-300">
                {task.description}
              </p>
            )}
            {task.skipReason && (
              <p className="mt-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-slate-300">
                Skip reason: {task.skipReason}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="Edit planned task"
              onClick={() => {
                setEditingTask(task);
                setTaskModalOpen(true);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Delete planned task"
              onClick={() => setDeleteTarget(task)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Action buttons */}
        {!isCompleted && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-2.5">
            {task.status !== 'IN_PROGRESS' && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void startPlannedTaskRecord(task.id)}
              >
                <Play className="h-3.5 w-3.5 text-cyan-400" />
                Start
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => void completePlannedTaskRecord(task.id)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Complete
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setRescheduleTarget(task);
                setRescheduleDate(todayIso >= task.date ? todayIso : task.date);
              }}
            >
              <CalendarClock className="h-3.5 w-3.5" />
              Reschedule
            </Button>
            {!isSkipped && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSkipTarget(task);
                  setSkipReason('');
                }}
              >
                <SkipForward className="h-3.5 w-3.5" />
                Skip
              </Button>
            )}
          </div>
        )}
      </Card>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-50">
            JEE 2027 Planner
          </h1>
          <p className="text-xs text-slate-400">
            {allTasks.length} planned task(s) · Exam date:{' '}
            {profile.examDate
              ? formatDisplayDate(profile.examDate)
              : 'Not confirmed'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/planner/import">
            <Button size="sm">
              <Sparkles className="h-4 w-4" />
              Import AI Plan
            </Button>
          </Link>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Task
          </Button>
        </div>
      </div>

      {/* View Mode Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ['daily', 'Daily'],
            ['calendar', 'Calendar'],
            ['weekly', 'Weekly'],
            ['subjects', 'Subjects'],
            ['backlog', `Backlog (${backlogTasks.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setViewMode(key)}
            className={`min-h-[38px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === key
                ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Subject & Phase Filters */}
      <Card padding="sm" className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', ...SUBJECTS] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSubjectFilter(s)}
              className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                subjectFilter === s
                  ? 'border-blue-400/40 bg-blue-500/25 text-blue-200'
                  : 'border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <select
          aria-label="Filter by preparation stage"
          value={phaseFilter}
          onChange={(e) => setPhaseFilter(e.target.value as 'ALL' | PrepPhase)}
          className="min-h-[38px] w-full rounded-lg border border-white/12 bg-slate-950/80 px-2.5 text-xs text-slate-200"
        >
          <option value="ALL">All Preparation Stages (Phase A–E)</option>
          {PREP_PHASES.map((ph) => (
            <option key={ph} value={ph}>
              {PREP_PHASE_LABELS[ph]}
            </option>
          ))}
        </select>
      </Card>

      {/* DAILY VIEW */}
      {viewMode === 'daily' && (
        <div className="space-y-3">
          {/* Sticky Date Navigation */}
          <div className="glass-panel-elevated sticky top-14 z-20 rounded-2xl p-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() => shiftDate(-1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="text-center">
                <input
                  type="date"
                  aria-label="Select planner date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="text-sm font-bold text-slate-50 bg-transparent text-center cursor-pointer"
                />
                {dayMeta?.theme && (
                  <div className="text-[11px] font-medium text-cyan-300">
                    {dayMeta.dayNumber ? `Day ${dayMeta.dayNumber} · ` : ''}
                    {dayMeta.theme}
                  </div>
                )}
              </div>

              <button
                type="button"
                aria-label="Next day"
                onClick={() => shiftDate(1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Daily Objective & Progress */}
          <Card padding="sm" className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-100">
                  {dayMeta?.objective || `Schedule for ${formatDisplayDate(selectedDate)}`}
                </div>
                {dayMeta?.phase && (
                  <div className="text-[11px] text-slate-400">
                    {PREP_PHASE_LABELS[dayMeta.phase]}
                  </div>
                )}
              </div>
              <span className="text-xs font-bold text-cyan-300 tabular-nums">
                {dayMetrics.completed}/{dayMetrics.total} done (
                {dayMetrics.completionPercent}%)
              </span>
            </div>

            <ProgressBar
              value={dayMetrics.completed}
              max={Math.max(1, dayMetrics.total)}
              label="Daily planner completion"
              tone={dayMetrics.completionPercent === 100 && dayMetrics.total > 0 ? 'green' : 'blue'}
            />

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300 tabular-nums">
              <span>
                Planned: <strong>{formatDuration(dayMetrics.totalMinutes)}</strong>
              </span>
              <span>
                PYQ Target: <strong>{dayMetrics.totalQuestions} Qs</strong>
              </span>
              <span>
                Remaining: <strong>{dayMetrics.remaining}</strong>
              </span>
              {dayTasks.some((t) => t.taskType === 'MOCK_TEST') && (
                <Badge tone="blue">Mock Scheduled</Badge>
              )}
            </div>

            {dayCapacity.overloaded && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  Planned duration ({formatDuration(dayCapacity.totalMinutes)})
                  exceeds your daily capacity (
                  {formatDuration(dayCapacity.capacityMinutes)}).
                </span>
              </div>
            )}
          </Card>

          {dayTasks.length === 0 ? (
            <EmptyState
              icon={<CalendarIcon className="h-5 w-5" />}
              title="No tasks planned for this date"
              description="Import a complete date-wise AI plan from ChatGPT or add a task manually."
              action={
                <div className="flex gap-2">
                  <Link to="/planner/import">
                    <Button size="sm">Import AI Plan</Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setEditingTask(null);
                      setTaskModalOpen(true);
                    }}
                  >
                    + Add Task
                  </Button>
                </div>
              }
            />
          ) : (
            <div className="space-y-2.5">{dayTasks.map(renderTaskCard)}</div>
          )}

          {/* Adaptive Daily Recommendations */}
          {(() => {
            const adaptive = generateAdaptiveRecommendations({
              profile,
              chapters,
              studySessions,
              mockTests,
              existingTasks: allTasks,
              targetDate: selectedDate,
              todayIso,
            });
            if (adaptive.recommendations.length === 0) return null;
            return (
              <Card padding="sm" className="border-cyan-400/30 bg-gradient-to-br from-blue-500/12 to-cyan-500/8 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-cyan-400" />
                      <h2 className="text-xs font-bold text-slate-100">
                        Adaptive Suggestions for {formatShortDate(selectedDate)}
                      </h2>
                      {adaptive.isProvisional && (
                        <Badge tone="amber">Provisional</Badge>
                      )}
                    </div>
                    {adaptive.provisionalReason && (
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        {adaptive.provisionalReason}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      for (const rec of adaptive.recommendations) {
                        await savePlannedTaskRecord(rec.task);
                      }
                    }}
                  >
                    Add All ({adaptive.recommendations.length})
                  </Button>
                </div>

                <div className="space-y-2">
                  {adaptive.recommendations.map((rec) => (
                    <div
                      key={rec.task.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-white/12 bg-slate-950/60 p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1">
                          <Badge tone={subjectBadgeTone(rec.task.subject)}>
                            {rec.task.subject}
                          </Badge>
                          <Badge tone="neutral">{rec.task.taskType}</Badge>
                          <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                            {formatDuration(rec.task.durationMinutes)}
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-bold text-slate-100">
                          {rec.task.title}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {rec.explanation}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => void savePlannedTaskRecord(rec.task)}
                      >
                        Add
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })()}
        </div>
      )}

      {/* CALENDAR VIEW */}
      {viewMode === 'calendar' && (
        <Card>
          <h2 className="mb-3 text-sm font-bold text-slate-100">
            Preparation Calendar
          </h2>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {timelineDates.map((d) => {
              const list = filteredAllTasks.filter((t) => t.date === d);
              const done = list.filter((t) => t.status === 'COMPLETED').length;
              const isSelected = d === selectedDate;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d);
                    setViewMode('daily');
                  }}
                  className={`flex min-h-[60px] flex-col items-start justify-between rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100'
                      : list.length > 0
                        ? 'border-white/12 bg-white/6 text-slate-100 hover:bg-white/10'
                        : 'border-white/8 bg-white/3 text-slate-500'
                  }`}
                >
                  <span className="text-[11px] font-bold tabular-nums">
                    {formatShortDate(d)}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                    {list.length > 0 ? `${done}/${list.length} tasks` : 'Empty'}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* WEEKLY OVERVIEW */}
      {viewMode === 'weekly' && (
        <div className="space-y-2.5">
          {Array.from({ length: Math.ceil(timelineDates.length / 7) }).map(
            (_, weekIdx) => {
              const slice = timelineDates.slice(weekIdx * 7, weekIdx * 7 + 7);
              const weekTasks = filteredAllTasks.filter((t) =>
                slice.includes(t.date),
              );
              const weekDone = weekTasks.filter(
                (t) => t.status === 'COMPLETED',
              ).length;
              const weekMins = weekTasks.reduce(
                (s, t) => s + t.durationMinutes,
                0,
              );
              return (
                <Card key={weekIdx} padding="sm">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-100">
                      Week {weekIdx + 1}: {formatShortDate(slice[0])} –{' '}
                      {formatShortDate(slice[slice.length - 1])}
                    </span>
                    <span className="font-semibold text-slate-300 tabular-nums">
                      {weekDone}/{weekTasks.length} done ·{' '}
                      {formatDuration(weekMins)}
                    </span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar
                      value={weekDone}
                      max={Math.max(1, weekTasks.length)}
                      tone="blue"
                    />
                  </div>
                </Card>
              );
            },
          )}
        </div>
      )}

      {/* SUBJECT-WISE SCHEDULE */}
      {viewMode === 'subjects' && (
        <div className="space-y-3">
          {SUBJECTS.map((subj) => {
            const list = filteredAllTasks.filter((t) => t.subject === subj);
            const done = list.filter((t) => t.status === 'COMPLETED').length;
            return (
              <Card key={subj} padding="sm">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-100">{subj}</h2>
                  <Badge tone={subjectBadgeTone(subj)}>
                    {done}/{list.length} completed
                  </Badge>
                </div>
                {list.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No {subj} tasks planned yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-white/10">
                    {list.slice(0, 12).map((t) => (
                      <li
                        key={t.id}
                        className="flex items-center justify-between gap-2 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-slate-100">
                            {t.title}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatShortDate(t.date)} · {t.chapterName}
                          </div>
                        </div>
                        <Badge tone={statusBadgeTone(t.status)}>
                          {t.status}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* BACKLOG & MISSED */}
      {viewMode === 'backlog' && (
        <div className="space-y-2.5">
          {backlogTasks.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="No backlog tasks"
              description="Missed or rescheduled tasks appear here so you can move them without losing their original date."
            />
          ) : (
            backlogTasks.map(renderTaskCard)
          )}
        </div>
      )}

      {/* Add/Edit Task Modal */}
      <Modal
        open={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        title={editingTask ? 'Edit Planned Task' : 'Add Planned Task'}
      >
        <PlannedTaskModal
          chapters={chapters}
          defaultDate={selectedDate}
          initial={editingTask}
          onCancel={() => {
            setTaskModalOpen(false);
            setEditingTask(null);
          }}
          onSave={async (task) => {
            await savePlannedTaskRecord(task);
            setTaskModalOpen(false);
            setEditingTask(null);
          }}
        />
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={rescheduleTarget !== null}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Task"
        subtitle={
          rescheduleTarget
            ? `Original date: ${formatDisplayDate(rescheduleTarget.originalDate)}`
            : undefined
        }
      >
        <div className="space-y-3">
          <Input
            label="New Target Date"
            type="date"
            value={rescheduleDate}
            onChange={(e) => setRescheduleDate(e.target.value)}
          />
          {rescheduleCapacityWarning?.overloaded && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Warning: Moving this task brings {formatShortDate(rescheduleDate)}{' '}
                to {formatDuration(rescheduleCapacityWarning.totalMinutes)},
                exceeding your daily capacity of{' '}
                {formatDuration(rescheduleCapacityWarning.capacityMinutes)}.
              </span>
            </div>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setRescheduleTarget(null)}
            >
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (rescheduleTarget) {
                  await reschedulePlannedTaskRecord(
                    rescheduleTarget.id,
                    rescheduleDate,
                  );
                  setRescheduleTarget(null);
                }
              }}
            >
              Confirm Reschedule
            </Button>
          </div>
        </div>
      </Modal>

      {/* Skip Reason Modal */}
      <Modal
        open={skipTarget !== null}
        onClose={() => setSkipTarget(null)}
        title="Skip Task"
        subtitle={skipTarget?.title}
      >
        <div className="space-y-3">
          <Input
            label="Reason for skipping"
            placeholder="e.g. Already covered in mock analysis, low battery..."
            value={skipReason}
            onChange={(e) => setSkipReason(e.target.value)}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setSkipTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (skipTarget) {
                  await skipPlannedTaskRecord(skipTarget.id, skipReason);
                  setSkipTarget(null);
                }
              }}
            >
              Mark Skipped
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete Planned Task?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.title}" from ${formatDisplayDate(deleteTarget.date)}?`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleteTarget) {
            await deletePlannedTaskRecord(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
