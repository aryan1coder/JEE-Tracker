import { describe, expect, it } from 'vitest';
import { createDefaultProfile } from '../database/seed';
import { buildInitialChapters } from '../database/syllabus';
import { generateAdaptiveRecommendations } from '../services/adaptivePlanner';
import type { MockTest, PlannedTask } from '../types';

describe('Adaptive Daily Study Planner', () => {
  it('marks recommendations provisional when no study/mock history exists and never invents examDate', () => {
    const profile = createDefaultProfile();
    const chapters = buildInitialChapters('2026-12-18T00:00:00.000Z');

    const res = generateAdaptiveRecommendations({
      profile,
      chapters,
      studySessions: [],
      mockTests: [],
      existingTasks: [],
      targetDate: '2026-12-19',
      todayIso: '2026-12-18',
    });

    expect(res.isProvisional).toBe(true);
    expect(res.examDateKnown).toBe(false);
    expect(res.daysToExam).toBeNull();
    expect(res.recommendations.length).toBeGreaterThan(0);
    expect(res.recommendations.every((r) => r.explanation.length > 0)).toBe(true);
  });

  it('respects daily capacity limits and caps HARD chapters per day', () => {
    const profile = {
      ...createDefaultProfile(),
      dailyCapacityMinutes: 180,
      examDate: '2027-01-22',
    };
    const chapters = buildInitialChapters('2026-12-18T00:00:00.000Z');

    const res = generateAdaptiveRecommendations({
      profile,
      chapters,
      studySessions: [],
      mockTests: [],
      existingTasks: [],
      targetDate: '2026-12-19',
      todayIso: '2026-12-18',
    });

    const totalRecMinutes = res.recommendations.reduce(
      (s, r) => s + r.task.durationMinutes,
      0,
    );
    expect(totalRecMinutes).toBeLessThanOrEqual(180);
    const hardCount = res.recommendations.filter((r) => r.isHardChapter).length;
    expect(hardCount).toBeLessThanOrEqual(1);
    expect(res.examDateKnown).toBe(true);
  });

  it('includes mock analysis after a recent mock and preserves backlog count', () => {
    const profile = createDefaultProfile();
    const chapters = buildInitialChapters('2026-12-18T00:00:00.000Z');
    const mock: MockTest = {
      id: 'm_recent',
      name: 'Sprint Mock 1',
      date: '2026-12-18',
      physicsMarks: 10,
      chemistryMarks: 25,
      mathematicsMarks: 15,
      totalMarks: 50,
      correctAnswers: 15,
      incorrectAnswers: 10,
      unattemptedQuestions: 50,
      timeSpentMinutes: 180,
      source: 'NTA',
      notes: '',
      mistakeCategories: ['Conceptual gap'],
      markingScheme: { correctMarks: 4, incorrectMarks: -1, unattemptedMarks: 0 },
      createdAt: '2026-12-18T12:00:00.000Z',
      updatedAt: '2026-12-18T12:00:00.000Z',
    };

    const backlogTask: PlannedTask = {
      id: 'b1',
      planId: 'p1',
      date: '2026-12-17',
      originalDate: '2026-12-17',
      subject: 'Physics',
      chapterId: 'phy-11-units',
      chapterName: 'Units and Measurements',
      title: 'Missed task',
      taskType: 'PYQ',
      description: '',
      durationMinutes: 60,
      targetQuestions: 10,
      priority: 'HIGH',
      status: 'NOT_STARTED',
      completedAt: null,
      notes: '',
      skipReason: '',
      rescheduleCount: 0,
      createdAt: '2026-12-17T00:00:00.000Z',
      updatedAt: '2026-12-17T00:00:00.000Z',
    };

    const res = generateAdaptiveRecommendations({
      profile,
      chapters,
      studySessions: [],
      mockTests: [mock],
      existingTasks: [backlogTask],
      targetDate: '2026-12-19',
      todayIso: '2026-12-18',
    });

    expect(res.isProvisional).toBe(false);
    expect(res.backlogCount).toBe(1);
    expect(
      res.recommendations.some((r) => r.task.taskType === 'MOCK_ANALYSIS'),
    ).toBe(true);
  });
});
