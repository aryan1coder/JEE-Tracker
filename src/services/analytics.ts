import {
  CHAPTER_STATUSES,
  MISTAKE_CATEGORIES,
  SUBJECTS,
  type Chapter,
  type ChapterStatus,
  type MistakeCategory,
  type MockTest,
  type StudySession,
  type Subject,
} from '../types';
import { getDateRangeList } from '../utils/date';
import { roundTo } from '../utils/format';
import { isChapterCompletedForProgress } from './chapterRules';
import { calculateMockMetrics, sortMocksByDateAsc } from './mockCalculations';

export interface SubjectChapterProgress {
  subject: Subject;
  total: number;
  completed: number; // REVISED or MASTERED
  inProgress: number; // LEARNING or PRACTICING
  notStarted: number;
  mastered: number;
  completionPercent: number;
}

export interface DailyCompletionStats {
  totalTasks: number;
  completedTasks: number;
  completionPercent: number;
  totalMinutes: number;
}

export interface WeakChapterItem {
  chapter: Chapter;
  pyqAccuracy: number | null;
  weaknessScore: number;
  reason: string;
  basis: 'Measured' | 'Priority Plan';
}

export interface ConsistencyDay {
  date: string;
  sessionsCount: number;
  completedCount: number;
  minutes: number;
}

export function getSubjectChapterProgress(
  chapters: Chapter[],
): SubjectChapterProgress[] {
  return SUBJECTS.map((subject) => {
    const list = chapters.filter((c) => c.subject === subject);
    const total = list.length;
    const completed = list.filter((c) =>
      isChapterCompletedForProgress(c.status),
    ).length;
    const inProgress = list.filter(
      (c) => c.status === 'LEARNING' || c.status === 'PRACTICING',
    ).length;
    const notStarted = list.filter((c) => c.status === 'NOT STARTED').length;
    const mastered = list.filter((c) => c.status === 'MASTERED').length;

    return {
      subject,
      total,
      completed,
      inProgress,
      notStarted,
      mastered,
      completionPercent: total > 0 ? roundTo((completed / total) * 100, 1) : 0,
    };
  });
}

export function getChapterStatusCounts(
  chapters: Chapter[],
): Record<ChapterStatus, number> {
  const counts = Object.fromEntries(
    CHAPTER_STATUSES.map((status) => [status, 0]),
  ) as Record<ChapterStatus, number>;

  for (const ch of chapters) {
    counts[ch.status] += 1;
  }
  return counts;
}

export function getDailyCompletionStats(
  sessions: StudySession[],
  dateIso: string,
): DailyCompletionStats {
  const daySessions = sessions.filter((s) => s.date === dateIso);
  const totalTasks = daySessions.length;
  const completedTasks = daySessions.filter((s) => s.completed).length;
  const totalMinutes = daySessions.reduce(
    (sum, s) => sum + s.durationMinutes,
    0,
  );

  return {
    totalTasks,
    completedTasks,
    completionPercent:
      totalTasks > 0 ? roundTo((completedTasks / totalTasks) * 100, 1) : 0,
    totalMinutes,
  };
}

export function getStudyConsistencyGrid(
  sessions: StudySession[],
  startIso: string,
  endIso: string,
): ConsistencyDay[] {
  const days = getDateRangeList(startIso, endIso);
  const byDate = new Map<string, StudySession[]>();

  for (const session of sessions) {
    const list = byDate.get(session.date) ?? [];
    list.push(session);
    byDate.set(session.date, list);
  }

  return days.map((date) => {
    const list = byDate.get(date) ?? [];
    return {
      date,
      sessionsCount: list.length,
      completedCount: list.filter((s) => s.completed).length,
      minutes: list.reduce((sum, s) => sum + s.durationMinutes, 0),
    };
  });
}

export function getSubjectMockAverages(mocks: MockTest[]): Array<{
  subject: Subject;
  averageMarks: number;
  latestMarks: number;
}> {
  if (mocks.length === 0) return [];
  const asc = sortMocksByDateAsc(mocks);
  const latest = asc[asc.length - 1];

  return SUBJECTS.map((subject) => {
    const key =
      subject === 'Physics'
        ? 'physicsMarks'
        : subject === 'Chemistry'
          ? 'chemistryMarks'
          : 'mathematicsMarks';

    const avg =
      mocks.reduce((sum, m) => sum + m[key], 0) / mocks.length;

    return {
      subject,
      averageMarks: roundTo(avg, 1),
      latestMarks: latest[key],
    };
  });
}

export function getScoreProgressionSeries(mocks: MockTest[]): Array<{
  name: string;
  date: string;
  totalMarks: number;
  accuracyPercent: number;
  physicsMarks: number;
  chemistryMarks: number;
  mathematicsMarks: number;
}> {
  return sortMocksByDateAsc(mocks).map((m) => ({
    name: m.name,
    date: m.date,
    totalMarks: m.totalMarks,
    accuracyPercent: calculateMockMetrics(m).accuracyPercent,
    physicsMarks: m.physicsMarks,
    chemistryMarks: m.chemistryMarks,
    mathematicsMarks: m.mathematicsMarks,
  }));
}

const LEGACY_MISTAKE_MAP: Record<string, MistakeCategory> = {
  'Calculation Error': 'Calculation error',
  'Conceptual Gap': 'Conceptual gap',
  'Silly Mistake': 'Silly mistake',
  'Time Pressure': 'Time pressure',
  'Formula Forgotten': 'Formula forgotten',
  'Misread Question': 'Question misread',
};

export function getMistakeCategoryCounts(
  mocks: MockTest[],
): Array<{ category: MistakeCategory; count: number }> {
  const counts = new Map<MistakeCategory, number>(
    MISTAKE_CATEGORIES.map((c) => [c, 0]),
  );
  for (const mock of mocks) {
    for (const rawCat of mock.mistakeCategories) {
      const cat = LEGACY_MISTAKE_MAP[rawCat] ?? rawCat;
      if (counts.has(cat)) {
        counts.set(cat, (counts.get(cat) ?? 0) + 1);
      }
    }
  }
  return Array.from(counts.entries())
    .map(([category, count]) => ({ category, count }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);
}

export interface SubjectStudyAnalytics {
  subject: Subject;
  questionsAttempted: number;
  questionsCorrect: number;
  questionsIncorrect: number;
  accuracyPercent: number | null;
  averageConfidence: number | null;
  revisionCount: number;
}

export function getSubjectStudyAnalytics(
  sessions: StudySession[],
  chapters: Chapter[],
): SubjectStudyAnalytics[] {
  return SUBJECTS.map((subject) => {
    const subjSessions = sessions.filter((s) => s.subject === subject);
    const subjChapters = chapters.filter((c) => c.subject === subject);

    const questionsAttempted = subjSessions.reduce(
      (s, x) => s + x.pyqsAttempted,
      0,
    );
    const questionsCorrect = subjSessions.reduce(
      (s, x) => s + x.pyqsCorrect,
      0,
    );
    const questionsIncorrect = subjSessions.reduce(
      (s, x) => s + x.pyqsIncorrect,
      0,
    );
    const decided = questionsCorrect + questionsIncorrect;

    const revisionCount = subjSessions.reduce(
      (s, x) => s + x.revisionSessions,
      0,
    );

    const measuredChapters = subjChapters.filter(
      (c) => c.status !== 'NOT STARTED' || c.confidence > 1,
    );
    const averageConfidence =
      measuredChapters.length > 0
        ? roundTo(
            measuredChapters.reduce((s, c) => s + c.confidence, 0) /
              measuredChapters.length,
            2,
          )
        : null;

    return {
      subject,
      questionsAttempted,
      questionsCorrect,
      questionsIncorrect,
      accuracyPercent:
        decided > 0 ? roundTo((questionsCorrect / decided) * 100, 1) : null,
      averageConfidence,
      revisionCount,
    };
  });
}

export function getWeakChapterRankings(
  chapters: Chapter[],
  limit = 10,
): WeakChapterItem[] {
  const items: WeakChapterItem[] = [];

  for (const ch of chapters) {
    const pyqAccuracy =
      ch.pyqsAttempted > 0
        ? roundTo((ch.pyqsCorrect / ch.pyqsAttempted) * 100, 1)
        : null;

    const hasMeasuredSignal =
      ch.pyqsAttempted > 0 ||
      ch.confidence < 3 ||
      ch.status === 'LEARNING' ||
      ch.status === 'PRACTICING';

    if (ch.status === 'MASTERED') continue;

    let score = 0;
    const reasons: string[] = [];

    if (ch.priority === 'HIGH') {
      score += 20;
      reasons.push('High priority');
    }
    if (ch.status === 'NOT STARTED') {
      score += 18;
      reasons.push('Not started');
    } else if (ch.status === 'LEARNING') {
      score += 12;
      reasons.push('Still learning');
    }
    if (ch.confidence <= 2) {
      score += (3 - ch.confidence) * 15;
      reasons.push(`Low confidence (${ch.confidence}/5)`);
    }
    if (pyqAccuracy !== null && pyqAccuracy < 65) {
      score += Math.round((65 - pyqAccuracy) * 0.6);
      reasons.push(`PYQ accuracy ${pyqAccuracy}%`);
    }

    if (score > 0) {
      items.push({
        chapter: ch,
        pyqAccuracy,
        weaknessScore: score,
        reason: reasons.join(' · '),
        basis: hasMeasuredSignal && ch.pyqsAttempted > 0 ? 'Measured' : 'Priority Plan',
      });
    }
  }

  return items
    .sort((a, b) => b.weaknessScore - a.weaknessScore)
    .slice(0, limit);
}

export function getPyqPerformanceSummary(
  sessions: StudySession[],
  chapters: Chapter[],
): {
  sessionPyqsAttempted: number;
  sessionPyqsCorrect: number;
  sessionPyqsIncorrect: number;
  sessionPyqAccuracy: number | null;
  chapterPyqsAttempted: number;
  chapterPyqsCorrect: number;
  chapterPyqAccuracy: number | null;
} {
  const sessionPyqsAttempted = sessions.reduce(
    (s, x) => s + x.pyqsAttempted,
    0,
  );
  const sessionPyqsCorrect = sessions.reduce((s, x) => s + x.pyqsCorrect, 0);
  const sessionPyqsIncorrect = sessions.reduce(
    (s, x) => s + x.pyqsIncorrect,
    0,
  );
  const sessionDecided = sessionPyqsCorrect + sessionPyqsIncorrect;

  const chapterPyqsAttempted = chapters.reduce(
    (s, x) => s + x.pyqsAttempted,
    0,
  );
  const chapterPyqsCorrect = chapters.reduce((s, x) => s + x.pyqsCorrect, 0);

  return {
    sessionPyqsAttempted,
    sessionPyqsCorrect,
    sessionPyqsIncorrect,
    sessionPyqAccuracy:
      sessionDecided > 0
        ? roundTo((sessionPyqsCorrect / sessionDecided) * 100, 1)
        : null,
    chapterPyqsAttempted,
    chapterPyqsCorrect,
    chapterPyqAccuracy:
      chapterPyqsAttempted > 0
        ? roundTo((chapterPyqsCorrect / chapterPyqsAttempted) * 100, 1)
        : null,
  };
}
