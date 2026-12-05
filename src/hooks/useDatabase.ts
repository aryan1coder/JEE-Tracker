import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../database/db';
import { createDefaultProfile, ensureDatabaseSeeded } from '../database/seed';
import {
  chapterSchema,
  lectureRecordSchema,
  mockTestInputSchema,
  plannedTaskSchema,
  studentProfileSchema,
  studySessionInputSchema,
} from '../schemas';
import { applyStudySessionToChapter } from '../services/chapterRules';
import {
  computeLectureProgressUpdate,
  markLectureCompletedManually,
  markLectureUnavailable,
  resetLectureCompletion,
} from '../services/lectureProgress';
import {
  completePlannedTask,
  reschedulePlannedTask,
} from '../services/plannerService';
import { parseYouTubeUrl } from '../services/youtube';
import type {
  Chapter,
  LectureRecord,
  MockTest,
  PlannedDayMeta,
  PlannedTask,
  StudentProfile,
  StudySession,
  Subject,
} from '../types';
import { generateId } from '../utils/format';
import { sanitizeText } from '../utils/sanitize';

export function useDatabaseInit(): { ready: boolean; error: string | null } {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    ensureDatabaseSeeded(db)
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to initialize local IndexedDB storage.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { ready, error };
}

export function useProfile(): StudentProfile {
  const profile = useLiveQuery(() => db.profile.get('default'), []);
  return profile ?? createDefaultProfile();
}

export function useChapters(): Chapter[] {
  return useLiveQuery(() => db.chapters.toArray(), []) ?? [];
}

export function useStudySessions(): StudySession[] {
  return (
    useLiveQuery(
      () => db.studySessions.orderBy('date').reverse().toArray(),
      [],
    ) ?? []
  );
}

export function useMockTests(): MockTest[] {
  return (
    useLiveQuery(
      () => db.mockTests.orderBy('date').reverse().toArray(),
      [],
    ) ?? []
  );
}

export async function updateProfileRecord(
  next: StudentProfile,
): Promise<void> {
  const parsed = studentProfileSchema.parse({
    ...next,
    name: sanitizeText(next.name),
    targetAttempt: sanitizeText(next.targetAttempt),
    initialMockBaseline: sanitizeText(next.initialMockBaseline),
    updatedAt: new Date().toISOString(),
  });
  await db.profile.put(parsed);
}

export async function updateChapterRecord(next: Chapter): Promise<void> {
  const parsed = chapterSchema.parse({
    ...next,
    notes: sanitizeText(next.notes),
    updatedAt: new Date().toISOString(),
  });
  await db.chapters.put(parsed);
}

export async function createStudySessionRecord(
  input: Omit<StudySession, 'id' | 'createdAt' | 'updatedAt'>,
  syncToChapter = true,
): Promise<StudySession> {
  const sanitized = {
    ...input,
    chapterName: sanitizeText(input.chapterName),
    notes: sanitizeText(input.notes),
  };
  const valid = studySessionInputSchema.parse(sanitized);
  const now = new Date().toISOString();
  const record: StudySession = {
    ...valid,
    id: generateId('study'),
    createdAt: now,
    updatedAt: now,
  };

  await db.transaction('rw', db.studySessions, db.chapters, async () => {
    await db.studySessions.put(record);
    if (syncToChapter) {
      const ch = await db.chapters.get(record.chapterId);
      if (ch) {
        await db.chapters.put(applyStudySessionToChapter(ch, record));
      }
    }
  });

  return record;
}

export async function updateStudySessionRecord(
  id: string,
  input: Omit<StudySession, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const existing = await db.studySessions.get(id);
  if (!existing) throw new Error('Study session not found');

  const valid = studySessionInputSchema.parse({
    ...input,
    chapterName: sanitizeText(input.chapterName),
    notes: sanitizeText(input.notes),
  });

  await db.studySessions.put({
    ...valid,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  });
}

export async function toggleStudySessionCompleted(
  id: string,
): Promise<void> {
  const existing = await db.studySessions.get(id);
  if (!existing) return;
  await db.studySessions.update(id, {
    completed: !existing.completed,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteStudySessionRecord(id: string): Promise<void> {
  await db.studySessions.delete(id);
}

export async function createMockTestRecord(
  input: Omit<MockTest, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<MockTest> {
  const valid = mockTestInputSchema.parse({
    ...input,
    name: sanitizeText(input.name),
    source: sanitizeText(input.source),
    notes: sanitizeText(input.notes),
  });
  const now = new Date().toISOString();
  const record: MockTest = {
    ...valid,
    id: generateId('mock'),
    createdAt: now,
    updatedAt: now,
  };
  await db.mockTests.put(record);
  return record;
}

export async function updateMockTestRecord(
  id: string,
  input: Omit<MockTest, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const existing = await db.mockTests.get(id);
  if (!existing) throw new Error('Mock test not found');

  const valid = mockTestInputSchema.parse({
    ...input,
    name: sanitizeText(input.name),
    source: sanitizeText(input.source),
    notes: sanitizeText(input.notes),
  });

  await db.mockTests.put({
    ...valid,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteMockTestRecord(id: string): Promise<void> {
  await db.mockTests.delete(id);
}


export function usePlannedTasks(): PlannedTask[] {
  return (
    useLiveQuery(() => db.plannedTasks.orderBy('date').toArray(), []) ?? []
  );
}

export function usePlannedDays(): PlannedDayMeta[] {
  return (
    useLiveQuery(() => db.plannedDays.orderBy('date').toArray(), []) ?? []
  );
}

export async function savePlannedTaskRecord(
  task: PlannedTask,
): Promise<void> {
  const valid = plannedTaskSchema.parse({
    ...task,
    title: sanitizeText(task.title),
    description: sanitizeText(task.description),
    notes: sanitizeText(task.notes),
    skipReason: sanitizeText(task.skipReason),
    updatedAt: new Date().toISOString(),
  });
  await db.plannedTasks.put(valid);
}

export async function startPlannedTaskRecord(id: string): Promise<void> {
  const task = await db.plannedTasks.get(id);
  if (!task) return;
  await db.plannedTasks.update(id, {
    status: 'IN_PROGRESS',
    updatedAt: new Date().toISOString(),
  });
}

export async function completePlannedTaskRecord(id: string): Promise<void> {
  const task = await db.plannedTasks.get(id);
  if (!task) return;
  await db.plannedTasks.put(completePlannedTask(task));
}

export async function skipPlannedTaskRecord(
  id: string,
  reason: string,
): Promise<void> {
  const task = await db.plannedTasks.get(id);
  if (!task) return;
  await db.plannedTasks.update(id, {
    status: 'SKIPPED',
    skipReason: sanitizeText(reason),
    updatedAt: new Date().toISOString(),
  });
}

export async function reschedulePlannedTaskRecord(
  id: string,
  targetDate: string,
): Promise<void> {
  const task = await db.plannedTasks.get(id);
  if (!task) return;
  await db.plannedTasks.put(reschedulePlannedTask(task, targetDate));
}

export async function deletePlannedTaskRecord(id: string): Promise<void> {
  await db.plannedTasks.delete(id);
}


export function useLectures(): LectureRecord[] {
  return (
    useLiveQuery(
      async () => {
        const list = await db.lectures.toArray();
        return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      },
      [],
    ) ?? []
  );
}

export async function createLectureRecord(input: {
  chapterId: string;
  subject: Subject;
  chapterName: string;
  title: string;
  youtubeUrl: string;
}): Promise<LectureRecord> {
  const parsedUrl = parseYouTubeUrl(input.youtubeUrl);
  if (!parsedUrl.ok) {
    throw new Error(parsedUrl.error);
  }

  // Prevent duplicate videoId in the same chapter
  const existingInChapter = await db.lectures
    .where('chapterId')
    .equals(input.chapterId)
    .toArray();
  const dup = existingInChapter.find(
    (l) => l.youtubeVideoId === parsedUrl.videoId,
  );
  if (dup) {
    throw new Error(
      `This YouTube video is already added to "${input.chapterName}" as "${dup.title}".`,
    );
  }

  const nowIso = new Date().toISOString();
  const candidate: LectureRecord = {
    id: generateId('lec'),
    chapterId: input.chapterId,
    subject: input.subject,
    chapterName: sanitizeText(input.chapterName),
    title: sanitizeText(input.title),
    youtubeUrl: parsedUrl.canonicalUrl,
    youtubeVideoId: parsedUrl.videoId,
    durationSeconds: 0,
    watchedSeconds: 0,
    watchedPercentage: 0,
    lastPositionSeconds: 0,
    status: 'NOT_STARTED',
    completionMode: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    lastWatchedAt: null,
    completedAt: null,
  };

  const valid = lectureRecordSchema.parse(candidate);
  await db.lectures.put(valid);
  return valid;
}

export async function updateLectureDetailsRecord(
  id: string,
  updates: { title: string; youtubeUrl: string },
): Promise<void> {
  const existing = await db.lectures.get(id);
  if (!existing) throw new Error('Lecture not found');

  const parsedUrl = parseYouTubeUrl(updates.youtubeUrl);
  if (!parsedUrl.ok) {
    throw new Error(parsedUrl.error);
  }

  const urlChanged = parsedUrl.videoId !== existing.youtubeVideoId;
  if (urlChanged) {
    const siblings = await db.lectures
      .where('chapterId')
      .equals(existing.chapterId)
      .toArray();
    const dup = siblings.find(
      (l) => l.id !== id && l.youtubeVideoId === parsedUrl.videoId,
    );
    if (dup) {
      throw new Error(
        `This YouTube video already exists in this chapter as "${dup.title}".`,
      );
    }
  }

  const valid = lectureRecordSchema.parse({
    ...existing,
    title: sanitizeText(updates.title),
    youtubeUrl: parsedUrl.canonicalUrl,
    youtubeVideoId: parsedUrl.videoId,
    status:
      urlChanged && existing.status === 'UNAVAILABLE'
        ? 'NOT_STARTED'
        : existing.status,
    updatedAt: new Date().toISOString(),
  });
  await db.lectures.put(valid);
}

export async function saveLecturePlaybackProgress(
  id: string,
  currentTimeSeconds: number,
  durationSeconds: number,
  isBufferingOrNotReady: boolean,
  thresholdPercent = 90,
): Promise<void> {
  const existing = await db.lectures.get(id);
  if (!existing) return;
  const next = computeLectureProgressUpdate(existing, {
    currentTimeSeconds,
    durationSeconds,
    isBufferingOrNotReady,
    thresholdPercent,
  });
  if (next !== existing) {
    await db.lectures.put(next);
  }
}

export async function toggleLectureManualComplete(id: string): Promise<void> {
  const existing = await db.lectures.get(id);
  if (!existing) return;
  const next =
    existing.status === 'COMPLETED'
      ? resetLectureCompletion(existing)
      : markLectureCompletedManually(existing);
  await db.lectures.put(next);
}

export async function markLectureUnavailableRecord(id: string): Promise<void> {
  const existing = await db.lectures.get(id);
  if (!existing) return;
  await db.lectures.put(markLectureUnavailable(existing));
}

export async function deleteLectureRecord(id: string): Promise<void> {
  await db.lectures.delete(id);
}
