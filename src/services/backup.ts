import { db, type JeeCommandCenterDB } from '../database/db';
import { createDefaultProfile } from '../database/seed';
import { buildInitialChapters } from '../database/syllabus';
import { backupPayloadSchema } from '../schemas';
import type { BackupPayload } from '../types';

export const BACKUP_SCHEMA_VERSION = 3;

export async function createBackupPayload(
  targetDb: JeeCommandCenterDB = db,
): Promise<BackupPayload> {
  const [
    profile,
    chapters,
    studySessions,
    mockTests,
    plannedTasks,
    plannedDays,
    lectures,
  ] = await Promise.all([
    targetDb.profile.get('default'),
    targetDb.chapters.toArray(),
    targetDb.studySessions.toArray(),
    targetDb.mockTests.toArray(),
    targetDb.plannedTasks.toArray(),
    targetDb.plannedDays.toArray(),
    targetDb.lectures.toArray(),
  ]);

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appName: 'JEE COMMAND CENTER 2027',
    exportedAt: new Date().toISOString(),
    profile: profile ?? createDefaultProfile(),
    chapters,
    studySessions,
    mockTests,
    plannedTasks,
    plannedDays,
    lectures,
  };
}

export type BackupParseResult =
  | { ok: true; payload: BackupPayload }
  | { ok: false; error: string };

export function parseAndValidateBackup(rawJson: string): BackupParseResult {
  if (!rawJson.trim()) {
    return { ok: false, error: 'Backup file is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON syntax. The backup file appears corrupted.',
    };
  }

  const result = backupPayloadSchema.safeParse(parsed);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const location = firstIssue?.path.join('.') || 'root';
    return {
      ok: false,
      error: `Backup validation failed at "${location}": ${firstIssue?.message ?? 'Invalid schema'}`,
    };
  }

  return { ok: true, payload: result.data };
}

export async function restoreBackupToDatabase(
  payload: BackupPayload,
  targetDb: JeeCommandCenterDB = db,
): Promise<void> {
  await targetDb.transaction(
    'rw',
    [
      targetDb.profile,
      targetDb.chapters,
      targetDb.studySessions,
      targetDb.mockTests,
      targetDb.plannedTasks,
      targetDb.plannedDays,
      targetDb.lectures,
    ],
    async () => {
      await Promise.all([
        targetDb.profile.clear(),
        targetDb.chapters.clear(),
        targetDb.studySessions.clear(),
        targetDb.mockTests.clear(),
        targetDb.plannedTasks.clear(),
        targetDb.plannedDays.clear(),
        targetDb.lectures.clear(),
      ]);

      await targetDb.profile.put(payload.profile);
      if (payload.chapters.length > 0) {
        await targetDb.chapters.bulkPut(payload.chapters);
      }
      if (payload.studySessions.length > 0) {
        await targetDb.studySessions.bulkPut(payload.studySessions);
      }
      if (payload.mockTests.length > 0) {
        await targetDb.mockTests.bulkPut(payload.mockTests);
      }
      if (payload.plannedTasks && payload.plannedTasks.length > 0) {
        await targetDb.plannedTasks.bulkPut(payload.plannedTasks);
      }
      if (payload.plannedDays && payload.plannedDays.length > 0) {
        await targetDb.plannedDays.bulkPut(payload.plannedDays);
      }
      if (payload.lectures && payload.lectures.length > 0) {
        await targetDb.lectures.bulkPut(payload.lectures);
      }
    },
  );
}

export async function resetAllDatabaseData(
  targetDb: JeeCommandCenterDB = db,
): Promise<void> {
  const nowIso = new Date().toISOString();
  await targetDb.transaction(
    'rw',
    [
      targetDb.profile,
      targetDb.chapters,
      targetDb.studySessions,
      targetDb.mockTests,
      targetDb.plannedTasks,
      targetDb.plannedDays,
      targetDb.lectures,
    ],
    async () => {
      await Promise.all([
        targetDb.profile.clear(),
        targetDb.chapters.clear(),
        targetDb.studySessions.clear(),
        targetDb.mockTests.clear(),
        targetDb.plannedTasks.clear(),
        targetDb.plannedDays.clear(),
        targetDb.lectures.clear(),
      ]);
      await targetDb.profile.put(createDefaultProfile(nowIso));
      await targetDb.chapters.bulkPut(buildInitialChapters(nowIso));
    },
  );
}
