import type { Chapter, ChapterStatus, StudySession } from '../types';
import { getTodayIsoDate } from '../utils/date';

/**
 * Transitions a chapter's status.
 * Completing or revising a chapter NEVER automatically promotes it to MASTERED;
 * MASTERED must be explicitly chosen by the user.
 */
export function transitionChapterStatus(
  chapter: Chapter,
  nextStatus: ChapterStatus,
  todayIso = getTodayIsoDate(),
): Chapter {
  const shouldStampRevision =
    nextStatus === 'REVISED' || nextStatus === 'MASTERED';

  return {
    ...chapter,
    status: nextStatus,
    lastRevisionDate: shouldStampRevision
      ? todayIso
      : chapter.lastRevisionDate,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Updates a chapter's PYQ counters and revision date from a study session.
 * Never alters status to MASTERED automatically.
 */
export function applyStudySessionToChapter(
  chapter: Chapter,
  session: Pick<
    StudySession,
    'pyqsAttempted' | 'pyqsCorrect' | 'revisionSessions' | 'date' | 'completed'
  >,
): Chapter {
  const nextAttempted = chapter.pyqsAttempted + session.pyqsAttempted;
  const nextCorrect = Math.min(
    nextAttempted,
    chapter.pyqsCorrect + session.pyqsCorrect,
  );

  let nextStatus: ChapterStatus = chapter.status;
  if (chapter.status === 'NOT STARTED' && session.completed) {
    nextStatus = session.pyqsAttempted > 0 ? 'PRACTICING' : 'LEARNING';
  }

  return {
    ...chapter,
    status: nextStatus,
    pyqsAttempted: nextAttempted,
    pyqsCorrect: nextCorrect,
    lastStudiedDate: session.date,
    lastRevisionDate:
      session.revisionSessions > 0 ? session.date : chapter.lastRevisionDate,
    updatedAt: new Date().toISOString(),
  };
}

export function isChapterCompletedForProgress(status: ChapterStatus): boolean {
  return status === 'REVISED' || status === 'MASTERED';
}
