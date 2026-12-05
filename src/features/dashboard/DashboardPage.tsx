import {
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  FileSpreadsheet,
  Plus,
  Target,
  TrendingUp,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CircularProgress } from '../../components/ui/CircularProgress';
import { EmptyState } from '../../components/ui/EmptyState';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { StatCard } from '../../components/ui/StatCard';
import {
  toggleStudySessionCompleted,
  useChapters,
  useLectures,
  useMockTests,
  usePlannedTasks,
  useProfile,
  useStudySessions,
} from '../../hooks/useDatabase';
import {
  getDailyCompletionStats,
  getSubjectChapterProgress,
} from '../../services/analytics';
import { isChapterCompletedForProgress } from '../../services/chapterRules';
import { aggregateLecturesSummary } from '../../services/lectureProgress';
import { calculateMockSummary } from '../../services/mockCalculations';
import { getBacklogTasks } from '../../services/plannerService';
import {
  daysBetween,
  formatDisplayDate,
  getTodayIsoDate,
} from '../../utils/date';
import { formatDuration } from '../../utils/format';

export function DashboardPage() {
  const profile = useProfile();
  const chapters = useChapters();
  const sessions = useStudySessions();
  const mocks = useMockTests();
  const plannedTasks = usePlannedTasks();
  const lectures = useLectures();

  const todayIso = getTodayIsoDate();
  const mockSummary = calculateMockSummary(mocks);
  const subjectProgress = getSubjectChapterProgress(chapters);
  const dailyStats = getDailyCompletionStats(sessions, todayIso);
  const backlog = getBacklogTasks(plannedTasks, todayIso);
  const lectureSummary = aggregateLecturesSummary(lectures);

  const completedChapters = chapters.filter((c) =>
    isChapterCompletedForProgress(c.status),
  ).length;
  const pendingChapters = Math.max(0, chapters.length - completedChapters);

  const daysToEnd = daysBetween(todayIso, profile.prepEndDate);
  const daysToStart = daysBetween(todayIso, profile.prepStartDate);

  const countdownLabel =
    daysToEnd < 0
      ? 'Sprint ended'
      : daysToStart > 0
        ? `${daysToEnd}d to Jan 15 (starts in ${daysToStart}d)`
        : `${daysToEnd}d left`;

  const todayTargets = sessions.filter((s) => s.date === todayIso);
  const upcomingPlanned = plannedTasks
    .filter((t) => t.date >= todayIso && t.status !== 'COMPLETED')
    .slice(0, 4);

  const recentActivity = [
    ...sessions.slice(0, 4).map((s) => ({
      id: s.id,
      kind: 'study' as const,
      date: s.date,
      title: `${s.subject}: ${s.chapterName}`,
      meta: `${formatDuration(s.durationMinutes)} · ${s.pyqsAttempted} PYQs`,
      done: s.completed,
    })),
    ...mocks.slice(0, 3).map((m) => ({
      id: m.id,
      kind: 'mock' as const,
      date: m.date,
      title: m.name,
      meta: `Score ${m.totalMarks}/${profile.maxScore} · ${m.source}`,
      done: true,
    })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  return (
    <div className="space-y-4">
      {/* Hero Glass Header */}
      <Card className="border-cyan-400/25 bg-gradient-to-br from-blue-600/15 via-slate-900/60 to-cyan-500/10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="cyan">
                <CalendarClock className="h-3 w-3" />
                {countdownLabel}
              </Badge>
              <Badge tone="blue">{profile.targetAttempt}</Badge>
              {backlog.length > 0 && (
                <Badge tone="amber">{backlog.length} backlog</Badge>
              )}
            </div>
            <h1 className="mt-2.5 text-xl font-bold tracking-tight text-slate-50">
              JEE Command Center 2027
            </h1>
            <p className="mt-0.5 text-xs text-slate-300">
              Sprint: {formatDisplayDate(profile.prepStartDate)} –{' '}
              {formatDisplayDate(profile.prepEndDate)} · Baseline:{' '}
              {profile.initialMockBaseline}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="glass-subtle rounded-2xl px-3.5 py-2.5 text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                Target Score
              </div>
              <div className="text-2xl font-bold text-slate-50 tabular-nums">
                {profile.targetScore}
                <span className="text-xs font-medium text-slate-400">
                  /{profile.maxScore}
                </span>
              </div>
            </div>
            <div className="hidden sm:block">
              <CircularProgress
                value={completedChapters}
                max={Math.max(1, chapters.length)}
                label="Syllabus completion"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:flex-nowrap sm:items-center">
          <Link to="/planner" className="flex-1">
            <Button fullWidth size="sm">
              <CalendarClock className="h-4 w-4" />
              Open Planner
            </Button>
          </Link>
          <Link to="/lectures" className="flex-1">
            <Button fullWidth size="sm" variant="secondary">
              <Video className="h-4 w-4 text-cyan-400" />
              Lectures ({lectureSummary.totalLectures})
            </Button>
          </Link>
          <Link to="/study" className="flex-1">
            <Button fullWidth size="sm" variant="secondary">
              <Plus className="h-4 w-4" />
              Log Study
            </Button>
          </Link>
          <Link to="/mocks" className="flex-1">
            <Button fullWidth size="sm" variant="secondary">
              <Target className="h-4 w-4" />
              Add Mock
            </Button>
          </Link>
          <Link to="/export" className="col-span-2 sm:flex-1">
            <Button fullWidth size="sm" variant="secondary">
              <FileSpreadsheet className="h-4 w-4 text-cyan-400" />
              ChatGPT Export
            </Button>
          </Link>
        </div>
      </Card>

      {/* Core Metrics Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="Latest Mock"
          value={
            mockSummary.latestScore !== null
              ? `${mockSummary.latestScore}/${profile.maxScore}`
              : 'No mocks'
          }
          sublabel={
            mockSummary.latestTest
              ? mockSummary.latestTest.name
              : 'Enter a mock test'
          }
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <StatCard
          label="Highest Mock"
          value={
            mockSummary.highestScore !== null
              ? `${mockSummary.highestScore}/${profile.maxScore}`
              : '—'
          }
          sublabel={
            mockSummary.count > 0
              ? `Across ${mockSummary.count} test(s)`
              : 'No tests recorded'
          }
          icon={<Award className="h-4 w-4" />}
        />
        <StatCard
          label="Study Sessions"
          value={sessions.length}
          sublabel={`${sessions.filter((s) => s.completed).length} completed`}
          icon={<BookOpen className="h-4 w-4" />}
        />
        <StatCard
          label="Chapters Done"
          value={completedChapters}
          sublabel="Revised or Mastered"
        />
        <StatCard
          label="Pending"
          value={pendingChapters}
          sublabel={`Of ${chapters.length} units`}
        />
        <StatCard
          label="Today's Done"
          value={
            dailyStats.totalTasks > 0 ? `${dailyStats.completionPercent}%` : '0%'
          }
          sublabel={
            dailyStats.totalTasks > 0
              ? `${dailyStats.completedTasks}/${dailyStats.totalTasks} · ${formatDuration(dailyStats.totalMinutes)}`
              : 'No tasks today'
          }
          accent={dailyStats.totalTasks > 0}
        />
      </div>

      {/* Desktop 2-column grid for Subject Progress & Today's Targets */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-100">
              Subject-wise Syllabus Progress
            </h2>
            <Link
              to="/chapters"
              className="text-xs font-semibold text-cyan-400 hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="mt-3.5 space-y-3.5">
            {subjectProgress.map((sp) => (
              <div key={sp.subject} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-100">
                      {sp.subject}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      ({profile.subjectLevels[sp.subject]})
                    </span>
                  </div>
                  <span className="font-semibold text-slate-200 tabular-nums">
                    {sp.completed}/{sp.total} ({sp.completionPercent}%)
                  </span>
                </div>
                <ProgressBar
                  value={sp.completed}
                  max={sp.total}
                  label={`${sp.subject} syllabus progress`}
                  tone={sp.completionPercent >= 50 ? 'green' : 'blue'}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                Today&apos;s Study Targets
              </h2>
              <p className="text-[11px] text-slate-400">
                {formatDisplayDate(todayIso)}
              </p>
            </div>
            <Link
              to="/study"
              className="text-xs font-semibold text-cyan-400 hover:underline"
            >
              + Plan task
            </Link>
          </div>

          {todayTargets.length === 0 ? (
            <div className="mt-3">
              <EmptyState
                icon={<BookOpen className="h-5 w-5" />}
                title="No targets planned for today"
                description="Add a study session for Physics, Chemistry, or Mathematics to track today's completion."
                action={
                  <Link to="/study">
                    <Button size="sm">Plan Today&apos;s Study</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-white/10">
              {todayTargets.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => void toggleStudySessionCompleted(task.id)}
                    className="flex min-h-[40px] flex-1 items-center gap-2.5 text-left cursor-pointer"
                    aria-label={`Mark ${task.chapterName} as ${task.completed ? 'pending' : 'completed'}`}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-slate-500" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`truncate text-sm font-medium ${
                          task.completed
                            ? 'text-slate-500 line-through'
                            : 'text-slate-100'
                        }`}
                      >
                        {task.chapterName}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {task.subject} · {formatDuration(task.durationMinutes)}{' '}
                        · {task.pyqsAttempted} PYQs
                      </div>
                    </div>
                  </button>
                  <Badge tone={task.completed ? 'green' : 'amber'}>
                    {task.completed ? 'Done' : 'Pending'}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Upcoming Planned Tasks & Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-100">
              Upcoming Planned Tasks
            </h2>
            <Link
              to="/planner"
              className="text-xs font-semibold text-cyan-400 hover:underline"
            >
              Open Planner
            </Link>
          </div>
          {upcomingPlanned.length === 0 ? (
            <p className="mt-2.5 text-xs text-slate-400">
              No upcoming planner tasks scheduled. Import a ChatGPT plan or use
              Adaptive Suggestions in Planner.
            </p>
          ) : (
            <ul className="mt-2.5 divide-y divide-white/10">
              {upcomingPlanned.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-100">
                      {t.title}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {t.subject} · {t.chapterName} ·{' '}
                      {formatDuration(t.durationMinutes)}
                    </div>
                  </div>
                  <Badge tone="cyan">{formatDisplayDate(t.date)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-bold text-slate-100">Recent Activity</h2>
          {recentActivity.length === 0 ? (
            <p className="mt-2.5 text-xs text-slate-400">
              No study sessions or mock tests logged yet. Your measured activity
              will appear here.
            </p>
          ) : (
            <ul className="mt-2.5 divide-y divide-white/10">
              {recentActivity.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-100">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {item.meta}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge
                      tone={
                        item.kind === 'mock'
                          ? 'blue'
                          : item.done
                            ? 'green'
                            : 'neutral'
                      }
                    >
                      {item.kind === 'mock'
                        ? 'Mock'
                        : item.done
                          ? 'Study'
                          : 'Planned'}
                    </Badge>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      {formatDisplayDate(item.date)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
