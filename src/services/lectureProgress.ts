import type { LectureRecord } from '../types';
import { roundTo } from '../utils/format';

export interface PlaybackProgressInput {
  currentTimeSeconds: number;
  durationSeconds: number;
  isBufferingOrNotReady: boolean;
  thresholdPercent?: number;
  nowIso?: string;
}

/**
 * Computes updated lecture progress from actual in-app YouTube IFrame playback.
 * - Never saves progress while buffering or not ready.
 * - Never exceeds 100%.
 * - Preserves maximum watched position so replaying earlier segments does not inflate watched duration.
 * - Auto-completes at thresholdPercent (default 90%) and tags completionMode = 'AUTO_THRESHOLD'.
 */
export function computeLectureProgressUpdate(
  lecture: LectureRecord,
  input: PlaybackProgressInput,
): LectureRecord {
  const {
    currentTimeSeconds,
    durationSeconds,
    isBufferingOrNotReady,
    thresholdPercent = 90,
    nowIso = new Date().toISOString(),
  } = input;

  if (
    isBufferingOrNotReady ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0 ||
    !Number.isFinite(currentTimeSeconds)
  ) {
    return lecture;
  }

  const durationInt = Math.max(1, Math.floor(durationSeconds));
  const clampedCurrent = Math.max(
    0,
    Math.min(durationInt, Math.floor(currentTimeSeconds)),
  );

  // Preserve farthest watched position so replaying earlier parts does not add fake unique time
  const watchedSeconds = Math.min(
    durationInt,
    Math.max(lecture.watchedSeconds, clampedCurrent),
  );

  const watchedPercentage = Math.min(
    100,
    roundTo((watchedSeconds / durationInt) * 100, 1),
  );

  const alreadyCompleted = lecture.status === 'COMPLETED';
  const reachedThreshold =
    watchedSeconds > 0 && watchedPercentage >= thresholdPercent;

  const nextStatus: LectureRecord['status'] = alreadyCompleted
    ? 'COMPLETED'
    : reachedThreshold
      ? 'COMPLETED'
      : watchedSeconds > 0 || clampedCurrent > 0
        ? 'IN_PROGRESS'
        : 'NOT_STARTED';

  const nextCompletionMode = alreadyCompleted
    ? (lecture.completionMode ?? 'MANUAL')
    : reachedThreshold
      ? 'AUTO_THRESHOLD'
      : lecture.completionMode ?? null;

  const nextCompletedAt = alreadyCompleted
    ? lecture.completedAt
    : reachedThreshold
      ? nowIso
      : null;

  return {
    ...lecture,
    durationSeconds: durationInt,
    watchedSeconds,
    watchedPercentage,
    lastPositionSeconds: clampedCurrent,
    status: nextStatus,
    completionMode: nextCompletionMode,
    lastWatchedAt: nowIso,
    completedAt: nextCompletedAt,
    updatedAt: nowIso,
  };
}

export function markLectureCompletedManually(
  lecture: LectureRecord,
  nowIso = new Date().toISOString(),
): LectureRecord {
  return {
    ...lecture,
    status: 'COMPLETED',
    completionMode: 'MANUAL',
    completedAt: nowIso,
    updatedAt: nowIso,
  };
}

export function resetLectureCompletion(
  lecture: LectureRecord,
  nowIso = new Date().toISOString(),
): LectureRecord {
  return {
    ...lecture,
    status: lecture.watchedSeconds > 0 ? 'IN_PROGRESS' : 'NOT_STARTED',
    completionMode: null,
    completedAt: null,
    updatedAt: nowIso,
  };
}

export function markLectureUnavailable(
  lecture: LectureRecord,
  nowIso = new Date().toISOString(),
): LectureRecord {
  return {
    ...lecture,
    status: 'UNAVAILABLE',
    updatedAt: nowIso,
  };
}

export interface ChapterLectureSummary {
  totalLectures: number;
  completedLectures: number;
  inProgressLectures: number;
  notStartedLectures: number;
  unavailableLectures: number;
  overallWatchedPercentage: number;
}

export function aggregateChapterLectureProgress(
  chapterId: string,
  lectures: LectureRecord[],
): ChapterLectureSummary {
  const list = lectures.filter((l) => l.chapterId === chapterId);
  return aggregateLecturesSummary(list);
}

export function aggregateLecturesSummary(
  lectures: LectureRecord[],
): ChapterLectureSummary {
  const totalLectures = lectures.length;
  if (totalLectures === 0) {
    return {
      totalLectures: 0,
      completedLectures: 0,
      inProgressLectures: 0,
      notStartedLectures: 0,
      unavailableLectures: 0,
      overallWatchedPercentage: 0,
    };
  }

  let completedLectures = 0;
  let inProgressLectures = 0;
  let notStartedLectures = 0;
  let unavailableLectures = 0;
  let percentageSum = 0;

  for (const l of lectures) {
    if (l.status === 'COMPLETED') completedLectures += 1;
    else if (l.status === 'IN_PROGRESS') inProgressLectures += 1;
    else if (l.status === 'UNAVAILABLE') unavailableLectures += 1;
    else notStartedLectures += 1;

    percentageSum += Math.min(100, Math.max(0, l.watchedPercentage));
  }

  return {
    totalLectures,
    completedLectures,
    inProgressLectures,
    notStartedLectures,
    unavailableLectures,
    overallWatchedPercentage: roundTo(percentageSum / totalLectures, 1),
  };
}

export function formatVideoTime(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}
