import type { Chapter, ChapterPriority } from '../types';
import { daysBetween, getTodayIsoDate } from '../utils/date';
import { roundTo } from '../utils/format';

export interface ChapterPriorityEvaluation {
  effectivePriority: ChapterPriority;
  derivedPriority: ChapterPriority;
  isOverridden: boolean;
  reasons: string[];
  unfinishedPrerequisites: Chapter[];
  pyqAccuracy: number | null;
  revisionAgeDays: number | null;
  personalWeaknessLabel: 'Weak' | 'Developing' | 'Solid' | 'Unmeasured';
}

const PRIORITY_RANK: Record<ChapterPriority, number> = {
  CRITICAL: 3,
  HIGH: 2,
  MEDIUM: 1,
  LOW: 0,
};

export function evaluateChapterPriority(
  chapter: Chapter,
  allChapters: Chapter[],
  todayIso = getTodayIsoDate(),
): ChapterPriorityEvaluation {
  const byId = new Map(allChapters.map((c) => [c.id, c]));
  const prereqIds = chapter.prerequisites ?? [];
  const unfinishedPrerequisites = prereqIds
    .map((id) => byId.get(id))
    .filter(
      (p): p is Chapter =>
        p !== undefined &&
        p.status !== 'REVISED' &&
        p.status !== 'MASTERED',
    );

  // Count how many unfinished chapters depend on this chapter as a prerequisite
  const dependentsCount = allChapters.filter(
    (c) =>
      (c.prerequisites ?? []).includes(chapter.id) &&
      c.status !== 'REVISED' &&
      c.status !== 'MASTERED',
  ).length;

  const pyqAccuracy =
    chapter.pyqsAttempted > 0
      ? roundTo((chapter.pyqsCorrect / chapter.pyqsAttempted) * 100, 1)
      : null;

  const revisionAgeDays = chapter.lastRevisionDate
    ? Math.max(0, daysBetween(chapter.lastRevisionDate, todayIso))
    : null;

  let personalWeaknessLabel: ChapterPriorityEvaluation['personalWeaknessLabel'] =
    'Unmeasured';
  if (
    chapter.pyqsAttempted > 0 ||
    chapter.status !== 'NOT STARTED' ||
    chapter.confidence > 1
  ) {
    if (
      chapter.confidence <= 2 ||
      (pyqAccuracy !== null && pyqAccuracy < 55)
    ) {
      personalWeaknessLabel = 'Weak';
    } else if (
      chapter.confidence === 3 ||
      (pyqAccuracy !== null && pyqAccuracy < 75)
    ) {
      personalWeaknessLabel = 'Developing';
    } else {
      personalWeaknessLabel = 'Solid';
    }
  }

  const reasons: string[] = [];
  let derivedPriority: ChapterPriority;

  if (chapter.status === 'MASTERED') {
    derivedPriority = 'LOW';
    reasons.push('Marked MASTERED by user');
  } else if (chapter.status === 'REVISED') {
    if (revisionAgeDays !== null && revisionAgeDays > 14) {
      derivedPriority = 'HIGH';
      reasons.push(`Revision due (${revisionAgeDays}d since last revision)`);
    } else if (pyqAccuracy !== null && pyqAccuracy < 60 && chapter.pyqsAttempted >= 10) {
      derivedPriority = 'HIGH';
      reasons.push(`Revised, but PYQ accuracy is ${pyqAccuracy}%`);
    } else if (chapter.confidence >= 4) {
      derivedPriority = 'LOW';
      reasons.push(`Revised with ${chapter.confidence}/5 confidence`);
    } else {
      derivedPriority = 'MEDIUM';
      reasons.push('Revised; maintain with periodic practice');
    }
  } else {
    // NOT STARTED, LEARNING, or PRACTICING
    const hasLowAccuracy =
      pyqAccuracy !== null &&
      chapter.pyqsAttempted >= 10 &&
      pyqAccuracy < 50;
    const blocksDependents = dependentsCount >= 2;
    const isFoundation = prereqIds.length === 0 && dependentsCount >= 1;

    if (hasLowAccuracy) {
      derivedPriority = 'CRITICAL';
      reasons.push(
        `Low measured PYQ accuracy (${pyqAccuracy}% over ${chapter.pyqsAttempted} PYQs)`,
      );
    } else if (blocksDependents && chapter.status === 'NOT STARTED') {
      derivedPriority = 'CRITICAL';
      reasons.push(
        `Foundation prerequisite blocking ${dependentsCount} downstream chapter(s)`,
      );
    } else if (chapter.confidence <= 2 && isFoundation) {
      derivedPriority = 'CRITICAL';
      reasons.push(
        `Foundation chapter with low confidence (${chapter.confidence}/5)`,
      );
    } else if (
      chapter.confidence <= 2 ||
      chapter.status === 'LEARNING' ||
      chapter.status === 'PRACTICING'
    ) {
      derivedPriority = 'HIGH';
      reasons.push(
        chapter.status === 'NOT STARTED'
          ? `Unstarted with ${chapter.confidence}/5 confidence`
          : `${chapter.status} (${chapter.confidence}/5 confidence)`,
      );
    } else if (chapter.userDifficulty === 'EASY') {
      derivedPriority = 'MEDIUM';
      reasons.push('Lower user-assessed difficulty');
    } else {
      derivedPriority = 'MEDIUM';
      reasons.push('Moderate priority based on current progress');
    }
  }

  if (unfinishedPrerequisites.length > 0) {
    reasons.push(
      `Has ${unfinishedPrerequisites.length} unfinished prerequisite(s): ${unfinishedPrerequisites
        .slice(0, 2)
        .map((p) => p.name)
        .join(', ')}`,
    );
  }

  if (chapter.syllabusStatus === 'OUTSIDE_SYLLABUS') {
    reasons.push('Preserved record outside current official JEE Main syllabus');
  }

  const override = chapter.manualPriorityOverride ?? null;
  const effectivePriority = override ?? derivedPriority;

  return {
    effectivePriority,
    derivedPriority,
    isOverridden: override !== null,
    reasons,
    unfinishedPrerequisites,
    pyqAccuracy,
    revisionAgeDays,
    personalWeaknessLabel,
  };
}

export function sortChaptersByEffectivePriority(
  chapters: Chapter[],
  todayIso = getTodayIsoDate(),
): Array<{ chapter: Chapter; evaluation: ChapterPriorityEvaluation }> {
  return chapters
    .map((chapter) => ({
      chapter,
      evaluation: evaluateChapterPriority(chapter, chapters, todayIso),
    }))
    .sort((a, b) => {
      const diff =
        PRIORITY_RANK[b.evaluation.effectivePriority] -
        PRIORITY_RANK[a.evaluation.effectivePriority];
      if (diff !== 0) return diff;
      return a.chapter.name.localeCompare(b.chapter.name);
    });
}
