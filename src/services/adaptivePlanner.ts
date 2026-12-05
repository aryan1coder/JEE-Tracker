import {
  SUBJECTS,
  type Chapter,
  type MockTest,
  type PlannedTask,
  type StudentProfile,
  type StudySession,
  type Subject,
} from '../types';
import { daysBetween, getTodayIsoDate } from '../utils/date';
import { generateId } from '../utils/format';
import { evaluateChapterPriority } from './priorityEngine';
import { buildTaskSignature } from './planImporter';
import { getBacklogTasks } from './plannerService';

export interface AdaptiveTaskRecommendation {
  task: PlannedTask;
  explanation: string;
  isHardChapter: boolean;
}

export interface AdaptivePlanResult {
  targetDate: string;
  isProvisional: boolean;
  provisionalReason: string | null;
  examDateKnown: boolean;
  daysToExam: number | null;
  remainingCapacityMinutes: number;
  backlogCount: number;
  recommendations: AdaptiveTaskRecommendation[];
  summaryNotes: string[];
}

export function generateAdaptiveRecommendations(params: {
  profile: StudentProfile;
  chapters: Chapter[];
  studySessions: StudySession[];
  mockTests: MockTest[];
  existingTasks: PlannedTask[];
  targetDate: string;
  todayIso?: string;
}): AdaptivePlanResult {
  const {
    profile,
    chapters,
    studySessions,
    mockTests,
    existingTasks,
    targetDate,
  } = params;
  const todayIso = params.todayIso ?? getTodayIsoDate();
  const capacity = profile.dailyCapacityMinutes ?? 360;

  const alreadyPlannedMinutes = existingTasks
    .filter((t) => t.date === targetDate && t.status !== 'SKIPPED')
    .reduce((sum, t) => sum + t.durationMinutes, 0);

  let remainingCapacityMinutes = Math.max(0, capacity - alreadyPlannedMinutes);

  const existingSignatures = new Set(
    existingTasks.map((t) =>
      buildTaskSignature(t.date, t.subject, t.chapterName, t.title),
    ),
  );

  const hasPerformanceData =
    studySessions.length > 0 ||
    mockTests.length > 0 ||
    chapters.some((c) => c.pyqsAttempted > 0 || c.status !== 'NOT STARTED');

  const isProvisional = !hasPerformanceData;
  const provisionalReason = isProvisional
    ? 'Provisional plan: insufficient study or mock history. Recommendations are based on canonical syllabus prerequisites and initial settings.'
    : null;

  const examDateKnown = Boolean(profile.examDate);
  const daysToExam = profile.examDate
    ? daysBetween(todayIso, profile.examDate)
    : null;

  const backlog = getBacklogTasks(existingTasks, todayIso);
  const summaryNotes: string[] = [];
  if (backlog.length > 0) {
    summaryNotes.push(
      `${backlog.length} pending/missed backlog task(s) exist from earlier dates (preserved in Backlog, never silently discarded).`,
    );
  }
  if (!examDateKnown) {
    summaryNotes.push(
      'Exam date is not confirmed yet; sprint window end date is used without inventing an official exam date.',
    );
  }

  const recommendations: AdaptiveTaskRecommendation[] = [];
  let hardCount = existingTasks.filter((t) => {
    if (t.date !== targetDate || t.status === 'SKIPPED') return false;
    const ch = chapters.find((c) => c.id === t.chapterId);
    return ch?.userDifficulty === 'HARD';
  }).length;

  const nowIso = new Date().toISOString();

  // 1. If a recent mock exists in the last 3 days and no MOCK_ANALYSIS is planned on targetDate, suggest Mock Analysis
  const latestMock = [...mockTests].sort((a, b) =>
    b.date.localeCompare(a.date),
  )[0];
  if (
    latestMock &&
    daysBetween(latestMock.date, targetDate) <= 3 &&
    daysBetween(latestMock.date, targetDate) >= 0 &&
    remainingCapacityMinutes >= 45
  ) {
    // Pick weakest subject in latest mock
    const weakestSubj: Subject =
      latestMock.physicsMarks <= latestMock.chemistryMarks &&
      latestMock.physicsMarks <= latestMock.mathematicsMarks
        ? 'Physics'
        : latestMock.chemistryMarks <= latestMock.mathematicsMarks
          ? 'Chemistry'
          : 'Mathematics';

    const fallbackCh =
      chapters.find((c) => c.subject === weakestSubj) ?? chapters[0];
    if (fallbackCh) {
      const title = `Analyze ${latestMock.name} (${weakestSubj} focus)`;
      const sig = buildTaskSignature(
        targetDate,
        weakestSubj,
        fallbackCh.name,
        title,
      );
      if (!existingSignatures.has(sig)) {
        const dur = Math.min(60, remainingCapacityMinutes);
        recommendations.push({
          task: {
            id: generateId('adapt'),
            planId: 'adaptive-engine',
            date: targetDate,
            originalDate: targetDate,
            subject: weakestSubj,
            chapterId: fallbackCh.id,
            chapterName: fallbackCh.name,
            title,
            taskType: 'MOCK_ANALYSIS',
            description: `Review incorrect and unattempted ${weakestSubj} questions from ${latestMock.name}.`,
            durationMinutes: dur,
            targetQuestions: 0,
            priority: 'HIGH',
            status: 'NOT_STARTED',
            completedAt: null,
            notes: '',
            skipReason: '',
            rescheduleCount: 0,
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          explanation: `Recent mock "${latestMock.name}" (${latestMock.date}) had lowest marks in ${weakestSubj} (${weakestSubj === 'Physics' ? latestMock.physicsMarks : weakestSubj === 'Chemistry' ? latestMock.chemistryMarks : latestMock.mathematicsMarks}).`,
          isHardChapter: false,
        });
        existingSignatures.add(sig);
        remainingCapacityMinutes -= dur;
      }
    }
  }

  // 2. Balance Physics, Chemistry, Mathematics (1 prioritized task per subject, respecting capacity & max 1 HARD chapter/day)
  const officialChapters = chapters.filter(
    (c) => c.syllabusStatus !== 'OUTSIDE_SYLLABUS',
  );

  for (const subject of SUBJECTS) {
    if (remainingCapacityMinutes < 45) break;

    const candidates = officialChapters
      .filter((c) => c.subject === subject && c.status !== 'MASTERED')
      .map((c) => ({
        chapter: c,
        eval: evaluateChapterPriority(c, officialChapters, targetDate),
      }))
      .sort((a, b) => {
        // Prefer chapters whose prerequisites are finished
        const aBlocked = a.eval.unfinishedPrerequisites.length > 0 ? 1 : 0;
        const bBlocked = b.eval.unfinishedPrerequisites.length > 0 ? 1 : 0;
        if (aBlocked !== bBlocked) return aBlocked - bBlocked;

        const rank = { CRITICAL: 3, HIGH: 2, MEDIUM: 1, LOW: 0 };
        return rank[b.eval.effectivePriority] - rank[a.eval.effectivePriority];
      });

    // Pick first candidate that doesn't violate max 1 HARD chapter/day
    const chosen = candidates.find((cand) => {
      const isHard = cand.chapter.userDifficulty === 'HARD';
      if (isHard && hardCount >= 1) return false;
      return true;
    });

    if (!chosen) continue;

    const ch = chosen.chapter;
    const isHard = ch.userDifficulty === 'HARD';
    const needsRevision =
      ch.status === 'REVISED' ||
      (chosen.eval.revisionAgeDays !== null &&
        chosen.eval.revisionAgeDays >= 7);

    const taskType = needsRevision
      ? 'REVISION'
      : ch.status === 'NOT STARTED' || ch.status === 'LEARNING'
        ? 'CONCEPT'
        : 'PYQ';

    const title =
      taskType === 'REVISION'
        ? `Revise ${ch.name}`
        : taskType === 'CONCEPT'
          ? `Core Concepts & Examples: ${ch.name}`
          : `Timed PYQ Practice: ${ch.name}`;

    const sig = buildTaskSignature(targetDate, subject, ch.name, title);
    if (existingSignatures.has(sig)) continue;

    const durationMinutes = Math.min(
      taskType === 'REVISION' ? 60 : 90,
      remainingCapacityMinutes,
    );
    const targetQuestions = taskType === 'CONCEPT' ? 10 : 20;

    recommendations.push({
      task: {
        id: generateId('adapt'),
        planId: 'adaptive-engine',
        date: targetDate,
        originalDate: targetDate,
        subject,
        chapterId: ch.id,
        chapterName: ch.name,
        title,
        taskType,
        description: chosen.eval.reasons.join(' · '),
        durationMinutes,
        targetQuestions,
        priority: chosen.eval.effectivePriority,
        status: 'NOT_STARTED',
        completedAt: null,
        notes: '',
        skipReason: '',
        rescheduleCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      explanation: `${chosen.eval.effectivePriority} priority: ${chosen.eval.reasons[0] ?? 'Balanced subject coverage'}${isHard ? ' (capped at 1 HARD chapter today)' : ''}.`,
      isHardChapter: isHard,
    });

    existingSignatures.add(sig);
    remainingCapacityMinutes -= durationMinutes;
    if (isHard) hardCount += 1;
  }

  return {
    targetDate,
    isProvisional,
    provisionalReason,
    examDateKnown,
    daysToExam,
    remainingCapacityMinutes,
    backlogCount: backlog.length,
    recommendations,
    summaryNotes,
  };
}
