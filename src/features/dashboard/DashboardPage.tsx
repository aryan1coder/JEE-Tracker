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
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { StatCard } from '../../components/ui/StatCard';
import {
  toggleStudySessionCompleted,
  useChapters,
  useMockTests,
  useProfile,
  useStudySessions,
} from '../../hooks/useDatabase';
import {
  getDailyCompletionStats,
  getSubjectChapterProgress,
} from '../../services/analytics';
import { isChapterCompletedForProgress } from '../../services/chapterRules';
import { calculateMockSummary } from '../../services/mockCalculations';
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

  const todayIso = getTodayIsoDate();
  const mockSummary = calculateMockSummary(mocks);
  const subjectProgress = getSubjectChapterProgress(chapters);
  const dailyStats = getDailyCompletionStats(sessions, todayIso);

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
      {/* Hero Sprint Header */}
      <Card className="border-slate-200 bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="blue">
                <CalendarClock className="h-3 w-3" />
                {countdownLabel}
              </Badge>
              <Badge tone="neutral">{profile.targetAttempt}</Badge>
            </div>
            <h1 className="mt-2 text-lg font-bold tracking-tight text-slate-900">
              JEE Command Center 2027
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Sprint: {formatDisplayDate(profile.prepStartDate)} –{' '}
              {formatDisplayDate(profile.prepEndDate)} · Baseline:{' '}
              {profile.initialMockBaseline}
            </p>
          </div>
          <div className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-blue-700">
              Target Score
            </div>
            <div className="text-xl font-bold text-blue-900 tabular-nums">
              {profile.targetScore}
              <span className="text-xs font-medium text-blue-600">
                /{profile.maxScore}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Link to="/planner" className="flex-1">
            <Button fullWidth size="sm">
              <CalendarClock className="h-4 w-4" />
              Open Planner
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
          <Link to="/export" className="flex-1">
            <Button fullWidth size="sm" variant="secondary">
              <FileSpreadsheet className="h-4 w-4 text-blue-600" />
              ChatGPT Export
            </Button>
          </Link>
        </div>
      </Card>

      {/* Core Metrics Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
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
          label="Chapters Pending"
          value={pendingChapters}
          sublabel={`Of ${chapters.length} syllabus units`}
        />
        <StatCard
          label="Today's Completion"
          value={
            dailyStats.totalTasks > 0 ? `${dailyStats.completionPercent}%` : '0%'
          }
          sublabel={
            dailyStats.totalTasks > 0
              ? `${dailyStats.completedTasks}/${dailyStats.totalTasks} tasks · ${formatDuration(dailyStats.totalMinutes)}`
              : 'No tasks planned today'
          }
          accent={dailyStats.totalTasks > 0}
        />
      </div>

      {/* Subject-wise Progress */}
      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Subject-wise Syllabus Progress
          </h2>
          <Link
            to="/chapters"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            View all
          </Link>
        </div>
        <div className="mt-3 space-y-3">
          {subjectProgress.map((sp) => (
            <div key={sp.subject} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-800">
                    {sp.subject}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    ({profile.subjectLevels[sp.subject]})
                  </span>
                </div>
                <span className="font-semibold text-slate-700 tabular-nums">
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

      {/* Today's Study Targets */}
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Today&apos;s Study Targets
            </h2>
            <p className="text-[11px] text-slate-500">
              {formatDisplayDate(todayIso)}
            </p>
          </div>
          <Link
            to="/study"
            className="text-xs font-semibold text-blue-600 hover:underline"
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
          <ul className="mt-3 divide-y divide-slate-100">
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
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="h-5 w-5 shrink-0 text-slate-300" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`truncate text-sm font-medium ${
                        task.completed
                          ? 'text-slate-400 line-through'
                          : 'text-slate-900'
                      }`}
                    >
                      {task.chapterName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {task.subject} · {formatDuration(task.durationMinutes)} ·{' '}
                      {task.pyqsAttempted} PYQs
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

      {/* Recent Activity */}
      <Card>
        <h2 className="text-sm font-bold text-slate-900">Recent Activity</h2>
        {recentActivity.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No study sessions or mock tests logged yet. Your measured activity
            will appear here.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100">
            {recentActivity.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-900">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-500">{item.meta}</div>
                </div>
                <div className="shrink-0 text-right">
                  <Badge tone={item.kind === 'mock' ? 'blue' : item.done ? 'green' : 'neutral'}>
                    {item.kind === 'mock' ? 'Mock' : item.done ? 'Study' : 'Planned'}
                  </Badge>
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    {formatDisplayDate(item.date)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
