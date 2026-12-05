import type { StudentProfile } from '../types';
import { auditAndReconcileChapters } from '../services/syllabusIntegrity';
import { db, type JeeCommandCenterDB } from './db';
import { buildInitialChapters } from './syllabus';

export function createDefaultProfile(
  nowIso = new Date().toISOString(),
): StudentProfile {
  return {
    id: 'default',
    name: 'JEE 2027 Aspirant',
    targetAttempt: 'January 2027',
    targetScore: 160,
    maxScore: 300,
    prepStartDate: '2026-12-18',
    prepEndDate: '2027-01-15',
    examDate: null,
    dailyCapacityMinutes: 360,
    lectureCompletionThreshold: 90,
    lastBackupAt: null,
    initialMockBaseline: 'Below 50',
    subjectLevels: {
      Physics: 'Weak',
      Chemistry: 'Weak',
      Mathematics: 'Weak',
    },
    defaultMarkingScheme: {
      correctMarks: 4,
      incorrectMarks: -1,
      unattemptedMarks: 0,
    },
    updatedAt: nowIso,
  };
}

export async function ensureDatabaseSeeded(
  targetDb: JeeCommandCenterDB = db,
): Promise<void> {
  const nowIso = new Date().toISOString();
  await targetDb.transaction('rw', targetDb.profile, targetDb.chapters, async () => {
    const existingProfile = await targetDb.profile.get('default');
    if (!existingProfile) {
      await targetDb.profile.put(createDefaultProfile(nowIso));
    }

    const existingChapters = await targetDb.chapters.toArray();
    if (existingChapters.length === 0) {
      await targetDb.chapters.bulkPut(buildInitialChapters(nowIso));
    } else {
      const { reconciledChapters, changed } =
        auditAndReconcileChapters(existingChapters);
      if (changed) {
        await targetDb.chapters.clear();
        await targetDb.chapters.bulkPut(reconciledChapters);
      }
    }
  });
}
