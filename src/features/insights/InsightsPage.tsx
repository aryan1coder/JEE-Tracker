import { BarChart3, Calendar, Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  useChapters,
  useMockTests,
  useProfile,
  useStudySessions,
} from '../../hooks/useDatabase';
import {
  getMistakeCategoryCounts,
  getScoreProgressionSeries,
  getStudyConsistencyGrid,
  getSubjectChapterProgress,
  getSubjectMockAverages,
  getSubjectStudyAnalytics,
  getWeakChapterRankings,
} from '../../services/analytics';
import { formatShortDate } from '../../utils/date';
import { formatDuration } from '../../utils/format';

const GLASS_TOOLTIP_STYLE = {
  backgroundColor: 'rgba(13, 21, 38, 0.94)',
  border: '1px solid rgba(148, 163, 184, 0.28)',
  borderRadius: '12px',
  color: '#f8fafc',
  fontSize: '12px',
};

const AXIS_TICK_STYLE = { fontSize: 11, fill: '#94a3b8' };
const GRID_STROKE = 'rgba(148, 163, 184, 0.12)';

export function InsightsPage() {
  const profile = useProfile();
  const chapters = useChapters();
  const sessions = useStudySessions();
  const mocks = useMockTests();

  const progression = getScoreProgressionSeries(mocks);
  const subjectMockAvg = getSubjectMockAverages(mocks);
  const subjectChapters = getSubjectChapterProgress(chapters);
  const subjectStudy = getSubjectStudyAnalytics(sessions, chapters);
  const consistencyDays = getStudyConsistencyGrid(
    sessions,
    profile.prepStartDate,
    profile.prepEndDate,
  );
  const weakChapters = getWeakChapterRankings(chapters, 8);
  const mistakes = getMistakeCategoryCounts(mocks);

  const activeDaysCount = consistencyDays.filter(
    (d) => d.sessionsCount > 0,
  ).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-slate-50">
          Insights &amp; Analytics
        </h1>
        <p className="text-xs text-slate-400">
          Measured performance vs. priority plan — zero fabricated predictions
        </p>
      </div>

      {/* Data Basis Legend */}
      <div className="glass-panel flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-xs text-slate-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        <span>
          Charts below reflect only your recorded mock tests, study sessions,
          and chapter updates.
        </span>
      </div>

      {/* Score Progression, Accuracy Trend, Subject Mock Averages */}
      {progression.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No mock test data yet"
          description="Record at least one mock test to unlock score progression, subject averages, accuracy trend, and mistake analytics."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-100">
                Score Progression
              </h2>
              <Badge tone="cyan">Measured</Badge>
            </div>
            {progression.length < 2 && (
              <p className="mt-1 text-[11px] text-slate-400">
                Add at least 2 mocks to see a multi-test trend line.
              </p>
            )}
            <div className="mt-3 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progression}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatShortDate}
                    tick={AXIS_TICK_STYLE}
                    stroke="rgba(148,163,184,0.2)"
                  />
                  <YAxis
                    domain={[0, profile.maxScore]}
                    tick={AXIS_TICK_STYLE}
                    stroke="rgba(148,163,184,0.2)"
                    width={34}
                  />
                  <Tooltip contentStyle={GLASS_TOOLTIP_STYLE} />
                  <Line
                    type="monotone"
                    dataKey="totalMarks"
                    name="Total Marks"
                    stroke="#22d3ee"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#22d3ee', strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-100">
                Accuracy Trend (%)
              </h2>
              <Badge tone="cyan">Measured</Badge>
            </div>
            <div className="mt-3 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progression}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatShortDate}
                    tick={AXIS_TICK_STYLE}
                    stroke="rgba(148,163,184,0.2)"
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={AXIS_TICK_STYLE}
                    stroke="rgba(148,163,184,0.2)"
                    width={34}
                  />
                  <Tooltip contentStyle={GLASS_TOOLTIP_STYLE} />
                  <Line
                    type="monotone"
                    dataKey="accuracyPercent"
                    name="Accuracy %"
                    stroke="#34d399"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#34d399', strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-100">
                Subject-wise Mock Performance
              </h2>
              <Badge tone="cyan">Measured</Badge>
            </div>
            <div className="mt-3 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectMockAvg}>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                  <XAxis
                    dataKey="subject"
                    tick={AXIS_TICK_STYLE}
                    stroke="rgba(148,163,184,0.2)"
                  />
                  <YAxis
                    tick={AXIS_TICK_STYLE}
                    stroke="rgba(148,163,184,0.2)"
                    width={34}
                  />
                  <Tooltip contentStyle={GLASS_TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 11, color: '#cbd5e1' }} />
                  <Bar
                    dataKey="averageMarks"
                    name="Average Marks"
                    fill="#3b82f6"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="latestMarks"
                    name="Latest Marks"
                    fill="#22d3ee"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Subject Study Analytics */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-100">
            Subject Study &amp; PYQ Analytics
          </h2>
          <Badge tone="cyan">Measured</Badge>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {subjectStudy.map((s) => (
            <div
              key={s.subject}
              className="glass-subtle rounded-xl p-3 text-xs"
            >
              <div className="font-bold text-slate-100">{s.subject}</div>
              <div className="mt-1.5 space-y-1 text-[11px] text-slate-300 tabular-nums">
                <div>
                  Attempted: <strong>{s.questionsAttempted}</strong> (
                  {s.questionsCorrect}✓ / {s.questionsIncorrect}✗)
                </div>
                <div>
                  PYQ Accuracy:{' '}
                  <strong className="text-cyan-300">
                    {s.accuracyPercent !== null
                      ? `${s.accuracyPercent}%`
                      : 'No data'}
                  </strong>
                </div>
                <div>
                  Avg Confidence:{' '}
                  <strong>
                    {s.averageConfidence !== null
                      ? `${s.averageConfidence}/5`
                      : 'Unmeasured'}
                  </strong>
                </div>
                <div>
                  Revisions: <strong>{s.revisionCount}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Chapter Completion Chart & Consistency Calendar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-100">
              Chapter Completion by Subject
            </h2>
            <Badge tone="cyan">Measured</Badge>
          </div>
          <div className="mt-3 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChapters}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis
                  dataKey="subject"
                  tick={AXIS_TICK_STYLE}
                  stroke="rgba(148,163,184,0.2)"
                />
                <YAxis
                  tick={AXIS_TICK_STYLE}
                  stroke="rgba(148,163,184,0.2)"
                  width={30}
                />
                <Tooltip contentStyle={GLASS_TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: 11, color: '#cbd5e1' }} />
                <Bar
                  dataKey="completed"
                  name="Revised/Mastered"
                  stackId="a"
                  fill="#34d399"
                />
                <Bar
                  dataKey="inProgress"
                  name="Learning/Practicing"
                  stackId="a"
                  fill="#fbbf24"
                />
                <Bar
                  dataKey="notStarted"
                  name="Not Started"
                  stackId="a"
                  fill="rgba(148,163,184,0.28)"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-slate-100">
                Sprint Consistency Calendar
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
              {activeDaysCount}/{consistencyDays.length} active days
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {formatShortDate(profile.prepStartDate)} –{' '}
            {formatShortDate(profile.prepEndDate)}
          </p>

          <div className="mt-3 grid grid-cols-7 gap-1.5">
            {consistencyDays.map((day) => {
              const bg =
                day.minutes >= 180
                  ? 'border-cyan-400/50 bg-cyan-500/35 text-cyan-100'
                  : day.minutes >= 60
                    ? 'border-blue-400/40 bg-blue-500/25 text-blue-100'
                    : day.sessionsCount > 0
                      ? 'border-blue-400/25 bg-blue-500/15 text-blue-200'
                      : 'border-white/10 bg-white/4 text-slate-500';

              const dayNum = day.date.slice(8, 10);
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.sessionsCount} session(s), ${formatDuration(day.minutes)}`}
                  className={`flex h-9 flex-col items-center justify-center rounded-lg border text-[11px] font-semibold tabular-nums ${bg}`}
                >
                  {dayNum}
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Repeated Mistake Categories & Weak Chapter Rankings */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-100">
              Repeated Mistake Categories
            </h2>
            <Badge tone="cyan">Measured</Badge>
          </div>
          {mistakes.length === 0 ? (
            <p className="mt-2.5 text-xs text-slate-400">
              Tag mistake categories when recording mock tests to see recurring
              error patterns here.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {mistakes.map((m) => (
                <li
                  key={m.category}
                  className="glass-subtle flex items-center justify-between rounded-xl px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-slate-200">
                    {m.category}
                  </span>
                  <Badge tone="rose">{m.count} mock(s)</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-100">
              Weak Chapter Rankings
            </h2>
            <Badge tone="amber">Derived</Badge>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Ranked from your confidence ratings, PYQ accuracy, and sprint
            priorities.
          </p>
          {weakChapters.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">
              No weak chapters flagged.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-white/10">
              {weakChapters.map((item, idx) => (
                <li
                  key={item.chapter.id}
                  className="flex items-start justify-between gap-2 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-100">
                      {idx + 1}. {item.chapter.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {item.chapter.subject} · {item.reason}
                    </div>
                  </div>
                  <Badge
                    tone={item.basis === 'Measured' ? 'cyan' : 'neutral'}
                    className="shrink-0"
                  >
                    {item.basis}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
