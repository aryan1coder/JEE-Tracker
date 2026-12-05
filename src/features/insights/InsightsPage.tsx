import { BarChart3, Calendar, Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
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
        <h1 className="text-lg font-bold text-slate-900">
          Insights &amp; Analytics
        </h1>
        <p className="text-xs text-slate-500">
          Measured performance vs. priority plan — zero fabricated predictions
        </p>
      </div>

      {/* Data Basis Legend */}
      <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>
          Charts below reflect only your recorded mock tests, study sessions,
          and chapter updates.
        </span>
      </div>

      {/* 1. Score Progression & 2. Accuracy Trend */}
      {progression.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title="No mock test data yet"
          description="Record at least one mock test to unlock score progression, subject averages, accuracy trend, and mistake analytics."
        />
      ) : (
        <>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Score Progression
              </h2>
              <Badge tone="blue">Measured</Badge>
            </div>
            {progression.length < 2 && (
              <p className="mt-1 text-[11px] text-slate-500">
                Add at least 2 mocks to see a multi-test trend line.
              </p>
            )}
            <div className="mt-3 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progression}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatShortDate}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <YAxis
                    domain={[0, profile.maxScore]}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    width={34}
                  />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="totalMarks"
                    name="Total Marks"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#2563eb' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Accuracy Trend (%)
              </h2>
              <Badge tone="blue">Measured</Badge>
            </div>
            <div className="mt-3 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progression}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatShortDate}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    width={34}
                  />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="accuracyPercent"
                    name="Accuracy %"
                    stroke="#059669"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#059669' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Subject-wise Mock Performance
              </h2>
              <Badge tone="blue">Measured</Badge>
            </div>
            <div className="mt-3 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectMockAvg}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="subject"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} width={34} />
                  <Tooltip />
                  <Bar
                    dataKey="averageMarks"
                    name="Average Marks"
                    fill="#2563eb"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="latestMarks"
                    name="Latest Marks"
                    fill="#0f172a"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}

      {/* Subject Study Analytics */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Subject Study &amp; PYQ Analytics
          </h2>
          <Badge tone="blue">Measured</Badge>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {subjectStudy.map((s) => (
            <div
              key={s.subject}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
            >
              <div className="font-bold text-slate-900">{s.subject}</div>
              <div className="mt-1 space-y-0.5 text-[11px] text-slate-600 tabular-nums">
                <div>
                  Attempted: <strong>{s.questionsAttempted}</strong> (
                  {s.questionsCorrect}✓ / {s.questionsIncorrect}✗)
                </div>
                <div>
                  PYQ Accuracy:{' '}
                  <strong>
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

      {/* Chapter Completion Chart */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Chapter Completion by Subject
          </h2>
          <Badge tone="blue">Measured</Badge>
        </div>
        <div className="mt-3 h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={subjectChapters}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="subject"
                tick={{ fontSize: 11, fill: '#64748b' }}
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} width={30} />
              <Tooltip />
              <Bar
                dataKey="completed"
                name="Revised/Mastered"
                stackId="a"
                fill="#059669"
              />
              <Bar
                dataKey="inProgress"
                name="Learning/Practicing"
                stackId="a"
                fill="#f59e0b"
              />
              <Bar
                dataKey="notStarted"
                name="Not Started"
                stackId="a"
                fill="#cbd5e1"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Study Consistency Calendar */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Sprint Consistency Calendar
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
            {activeDaysCount}/{consistencyDays.length} active days
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-slate-500">
          {formatShortDate(profile.prepStartDate)} –{' '}
          {formatShortDate(profile.prepEndDate)}
        </p>

        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {consistencyDays.map((day) => {
            const bg =
              day.minutes >= 180
                ? 'bg-blue-600 text-white border-blue-600'
                : day.minutes >= 60
                  ? 'bg-blue-200 text-blue-900 border-blue-300'
                  : day.sessionsCount > 0
                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                    : 'bg-slate-50 text-slate-400 border-slate-200';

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

      {/* Repeated Mistake Categories */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Repeated Mistake Categories
          </h2>
          <Badge tone="blue">Measured</Badge>
        </div>
        {mistakes.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            Tag mistake categories when recording mock tests to see recurring
            error patterns here.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {mistakes.map((m) => (
              <li
                key={m.category}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
              >
                <span className="font-semibold text-slate-800">
                  {m.category}
                </span>
                <Badge tone="rose">{m.count} mock(s)</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Weak Chapter Rankings */}
      <Card>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Weak Chapter Rankings
          </h2>
          <Badge tone="amber">Derived</Badge>
        </div>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Ranked from your confidence ratings, PYQ accuracy, and sprint
          priorities.
        </p>
        {weakChapters.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            No weak chapters flagged.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {weakChapters.map((item, idx) => (
              <li
                key={item.chapter.id}
                className="flex items-start justify-between gap-2 py-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    {idx + 1}. {item.chapter.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {item.chapter.subject} · {item.reason}
                  </div>
                </div>
                <Badge
                  tone={item.basis === 'Measured' ? 'blue' : 'neutral'}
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
  );
}
