import { describe, expect, it } from 'vitest';
import {
  chapterSchema,
  mockTestInputSchema,
  studySessionInputSchema,
} from '../schemas';
import { parseAndValidateBackup } from '../services/backup';

describe('Schema validation for invalid inputs', () => {
  it('rejects study session when correct + incorrect PYQs exceed attempted', () => {
    const res = studySessionInputSchema.safeParse({
      date: '2026-12-20',
      subject: 'Physics',
      chapterId: 'phy-12-electrostatics',
      chapterName: 'Electrostatics',
      lecturesCompleted: 1,
      pyqsAttempted: 10,
      pyqsCorrect: 7,
      pyqsIncorrect: 5,
      revisionSessions: 0,
      durationMinutes: 60,
      notes: '',
      completed: true,
    });
    expect(res.success).toBe(false);
  });

  it('rejects mock test when subject marks do not equal total marks', () => {
    const res = mockTestInputSchema.safeParse({
      name: 'Mock 1',
      date: '2026-12-20',
      physicsMarks: 20,
      chemistryMarks: 20,
      mathematicsMarks: 20,
      totalMarks: 100,
      correctAnswers: 15,
      incorrectAnswers: 0,
      unattemptedQuestions: 60,
      timeSpentMinutes: 180,
      source: 'NTA',
      notes: '',
      mistakeCategories: [],
      markingScheme: { correctMarks: 4, incorrectMarks: -1, unattemptedMarks: 0 },
    });
    expect(res.success).toBe(false);
  });

  it('rejects chapter when pyqsCorrect exceeds pyqsAttempted', () => {
    const res = chapterSchema.safeParse({
      id: 'phy-11-kinematics',
      subject: 'Physics',
      name: 'Kinematics',
      classLevel: 'Class 11',
      priority: 'HIGH',
      status: 'PRACTICING',
      confidence: 2,
      pyqsAttempted: 5,
      pyqsCorrect: 6,
      lastRevisionDate: null,
      notes: '',
      updatedAt: '2026-12-20T00:00:00.000Z',
    });
    expect(res.success).toBe(false);
  });

  it('handles corrupted and invalid backup JSON gracefully', () => {
    const corrupted = parseAndValidateBackup('{not-valid-json');
    expect(corrupted.ok).toBe(false);

    const wrongApp = parseAndValidateBackup(
      JSON.stringify({ schemaVersion: 1, appName: 'OTHER' }),
    );
    expect(wrongApp.ok).toBe(false);
  });
});
