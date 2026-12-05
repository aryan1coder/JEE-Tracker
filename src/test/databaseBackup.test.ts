import { beforeEach, describe, expect, it } from 'vitest';
import { JeeCommandCenterDB } from '../database/db';
import { createDefaultProfile, ensureDatabaseSeeded } from '../database/seed';
import {
  createBackupPayload,
  parseAndValidateBackup,
  restoreBackupToDatabase,
} from '../services/backup';
import type { MockTest, StudySession } from '../types';

describe('IndexedDB persistence, CRUD, and backup restoration', () => {
  let testDb: JeeCommandCenterDB;

  beforeEach(async () => {
    testDb = new JeeCommandCenterDB(`test-db-${Math.random()}`);
    await ensureDatabaseSeeded(testDb);
  });

  it('seeds default JEE 2027 profile and uncompleted syllabus chapters', async () => {
    const profile = await testDb.profile.get('default');
    expect(profile?.targetScore).toBe(160);
    expect(profile?.prepStartDate).toBe('2026-12-18');
    expect(profile?.prepEndDate).toBe('2027-01-15');

    const chapters = await testDb.chapters.toArray();
    expect(chapters.length).toBeGreaterThan(40);
    expect(chapters.every((c) => c.status === 'NOT STARTED')).toBe(true);
  });

  it('persists study session CRUD and mock test CRUD in IndexedDB', async () => {
    const session: StudySession = {
      id: 'study_1',
      date: '2026-12-19',
      subject: 'Physics',
      chapterId: 'phy-12-current-electricity',
      chapterName: 'Current Electricity',
      lecturesCompleted: 2,
      pyqsAttempted: 15,
      pyqsCorrect: 10,
      pyqsIncorrect: 5,
      revisionSessions: 1,
      durationMinutes: 90,
      notes: 'Kirchhoff laws',
      completed: true,
      createdAt: '2026-12-19T10:00:00.000Z',
      updatedAt: '2026-12-19T10:00:00.000Z',
    };
    await testDb.studySessions.put(session);

    const mock: MockTest = {
      id: 'mock_1',
      name: 'Sprint Mock 1',
      date: '2026-12-20',
      physicsMarks: 24,
      chemistryMarks: 20,
      mathematicsMarks: 12,
      totalMarks: 56,
      correctAnswers: 16,
      incorrectAnswers: 8,
      unattemptedQuestions: 51,
      timeSpentMinutes: 180,
      source: 'NTA',
      notes: '',
      mistakeCategories: ['Calculation error'],
      markingScheme: { correctMarks: 4, incorrectMarks: -1, unattemptedMarks: 0 },
      createdAt: '2026-12-20T12:00:00.000Z',
      updatedAt: '2026-12-20T12:00:00.000Z',
    };
    await testDb.mockTests.put(mock);

    expect(await testDb.studySessions.count()).toBe(1);
    expect(await testDb.mockTests.count()).toBe(1);

    await testDb.studySessions.update('study_1', { durationMinutes: 120 });
    expect((await testDb.studySessions.get('study_1'))?.durationMinutes).toBe(120);

    await testDb.mockTests.delete('mock_1');
    expect(await testDb.mockTests.count()).toBe(0);
  });

  it('exports and restores backup JSON accurately', async () => {
    await testDb.profile.put({ ...createDefaultProfile(), targetScore: 175 });
    const payload = await createBackupPayload(testDb);
    const json = JSON.stringify(payload);

    const parsed = parseAndValidateBackup(json);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const freshDb = new JeeCommandCenterDB(`restore-db-${Math.random()}`);
    await restoreBackupToDatabase(parsed.payload, freshDb);

    const restoredProfile = await freshDb.profile.get('default');
    expect(restoredProfile?.targetScore).toBe(175);
    expect(await freshDb.chapters.count()).toBe(payload.chapters.length);
  });
});
