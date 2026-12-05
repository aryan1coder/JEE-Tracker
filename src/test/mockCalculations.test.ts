import { describe, expect, it } from 'vitest';
import {
  calculateMockMetrics,
  calculateMockSummary,
  calculateScoreFromCounts,
} from '../services/mockCalculations';
import type { MockTest } from '../types';

function makeMock(overrides: Partial<MockTest> = {}): MockTest {
  return {
    id: 'mock_1',
    name: 'Mock 1',
    date: '2026-12-20',
    physicsMarks: 20,
    chemistryMarks: 15,
    mathematicsMarks: 10,
    totalMarks: 45,
    correctAnswers: 15,
    incorrectAnswers: 15,
    unattemptedQuestions: 45,
    timeSpentMinutes: 180,
    source: 'NTA',
    notes: '',
    mistakeCategories: [],
    markingScheme: { correctMarks: 4, incorrectMarks: -1, unattemptedMarks: 0 },
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
    ...overrides,
  };
}

describe('Mock test calculations', () => {
  it('computes score from counts using JEE Main +4/-1/0 scheme', () => {
    const score = calculateScoreFromCounts(25, 10, 40, {
      correctMarks: 4,
      incorrectMarks: -1,
      unattemptedMarks: 0,
    });
    expect(score).toBe(90);
  });

  it('supports custom marking schemes', () => {
    const score = calculateScoreFromCounts(10, 5, 5, {
      correctMarks: 3,
      incorrectMarks: -2,
      unattemptedMarks: 0,
    });
    expect(score).toBe(20);
  });

  it('calculates accuracy, negative marks, attempt rate, and correctness percentage', () => {
    const metrics = calculateMockMetrics(
      makeMock({
        correctAnswers: 18,
        incorrectAnswers: 6,
        unattemptedQuestions: 51,
      }),
    );
    expect(metrics.totalQuestions).toBe(75);
    expect(metrics.attemptedQuestions).toBe(24);
    expect(metrics.accuracyPercent).toBe(75);
    expect(metrics.negativeMarks).toBe(6);
    expect(metrics.attemptRatePercent).toBe(32);
    expect(metrics.correctnessPercent).toBe(24);
  });

  it('returns 0 accuracy when no questions are attempted', () => {
    const metrics = calculateMockMetrics(
      makeMock({
        correctAnswers: 0,
        incorrectAnswers: 0,
        unattemptedQuestions: 75,
        totalMarks: 0,
        physicsMarks: 0,
        chemistryMarks: 0,
        mathematicsMarks: 0,
      }),
    );
    expect(metrics.accuracyPercent).toBe(0);
    expect(metrics.negativeMarks).toBe(0);
  });

  it('computes summary with latest, highest, average, and empty state', () => {
    expect(calculateMockSummary([]).latestScore).toBeNull();
    expect(calculateMockSummary([]).highestScore).toBeNull();

    const m1 = makeMock({
      id: 'm1',
      date: '2026-12-19',
      totalMarks: 45,
      correctAnswers: 15,
      incorrectAnswers: 15,
    });
    const m2 = makeMock({
      id: 'm2',
      date: '2026-12-25',
      physicsMarks: 40,
      chemistryMarks: 40,
      mathematicsMarks: 30,
      totalMarks: 110,
      correctAnswers: 30,
      incorrectAnswers: 10,
      unattemptedQuestions: 35,
    });

    const summary = calculateMockSummary([m1, m2]);
    expect(summary.count).toBe(2);
    expect(summary.latestScore).toBe(110);
    expect(summary.highestScore).toBe(110);
    expect(summary.averageScore).toBe(77.5);
    expect(summary.averageAccuracy).toBe(62.5);
  });
});
