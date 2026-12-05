import type { MarkingScheme, MockTest } from '../types';
import { roundTo } from '../utils/format';

export interface MockTestMetrics {
  totalQuestions: number;
  attemptedQuestions: number;
  accuracyPercent: number;
  negativeMarks: number;
  attemptRatePercent: number;
  correctnessPercent: number;
}

export interface MockSummary {
  count: number;
  latestTest: MockTest | null;
  latestScore: number | null;
  highestScore: number | null;
  averageScore: number | null;
  averageAccuracy: number | null;
}

export function calculateScoreFromCounts(
  correctAnswers: number,
  incorrectAnswers: number,
  unattemptedQuestions: number,
  scheme: MarkingScheme,
): number {
  return (
    correctAnswers * scheme.correctMarks +
    incorrectAnswers * scheme.incorrectMarks +
    unattemptedQuestions * scheme.unattemptedMarks
  );
}

export function calculateMockMetrics(mock: MockTest): MockTestMetrics {
  const attemptedQuestions = mock.correctAnswers + mock.incorrectAnswers;
  const totalQuestions = attemptedQuestions + mock.unattemptedQuestions;

  const accuracyPercent =
    attemptedQuestions > 0
      ? roundTo((mock.correctAnswers / attemptedQuestions) * 100, 1)
      : 0;

  const negativeMarks = Math.abs(
    roundTo(mock.incorrectAnswers * mock.markingScheme.incorrectMarks, 2),
  );

  const attemptRatePercent =
    totalQuestions > 0
      ? roundTo((attemptedQuestions / totalQuestions) * 100, 1)
      : 0;

  const correctnessPercent =
    totalQuestions > 0
      ? roundTo((mock.correctAnswers / totalQuestions) * 100, 1)
      : 0;

  return {
    totalQuestions,
    attemptedQuestions,
    accuracyPercent,
    negativeMarks,
    attemptRatePercent,
    correctnessPercent,
  };
}

export function sortMocksByDateAsc(mocks: MockTest[]): MockTest[] {
  return [...mocks].sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date);
    if (dateCmp !== 0) return dateCmp;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function sortMocksByDateDesc(mocks: MockTest[]): MockTest[] {
  return [...mocks].sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function calculateMockSummary(mocks: MockTest[]): MockSummary {
  if (mocks.length === 0) {
    return {
      count: 0,
      latestTest: null,
      latestScore: null,
      highestScore: null,
      averageScore: null,
      averageAccuracy: null,
    };
  }

  const desc = sortMocksByDateDesc(mocks);
  const latestTest = desc[0];
  let highestScore = mocks[0].totalMarks;
  let totalScoreSum = 0;
  let totalAccuracySum = 0;

  for (const mock of mocks) {
    if (mock.totalMarks > highestScore) {
      highestScore = mock.totalMarks;
    }
    totalScoreSum += mock.totalMarks;
    totalAccuracySum += calculateMockMetrics(mock).accuracyPercent;
  }

  return {
    count: mocks.length,
    latestTest,
    latestScore: latestTest.totalMarks,
    highestScore,
    averageScore: roundTo(totalScoreSum / mocks.length, 1),
    averageAccuracy: roundTo(totalAccuracySum / mocks.length, 1),
  };
}
