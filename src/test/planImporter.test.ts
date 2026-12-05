import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JeeCommandCenterDB } from '../database/db';
import { ensureDatabaseSeeded } from '../database/seed';
import { exportCurrentPlanAsJson } from '../services/exportReport';
import {
  executeAiPlanImport,
  validateAndPreviewAiPlan,
} from '../services/planImporter';
import type { MockTest, PlannedTask } from '../types';

const VALID_SAMPLE_PLAN = {
  schema_version: '1.0',
  plan_id: 'jee-main-2027-sprint-001',
  title: 'JEE Main January 2027 Preparation',
  target_score: 160,
  start_date: '2026-12-18',
  end_date: '2027-01-15',
  exam_date: null,
  timezone: 'Asia/Kolkata',
  daily_plans: [
    {
      date: '2026-12-18',
      day_number: 1,
      theme: 'Foundation',
      phase: 'PHASE_A',
      tasks: [
        {
          subject: 'Physics',
          chapter: 'Units and Measurements',
          task_type: 'CONCEPT',
          title: 'Study Units and Dimensions',
          duration_minutes: 90,
          target_questions: 15,
          priority: 'HIGH',
          description: 'Learn fundamental units and dimensional analysis.',
        },
        {
          subject: 'Chemistry',
          chapter: 'Some Basic Concepts of Chemistry',
          task_type: 'PYQ',
          title: 'Mole Concept practice',
          duration_minutes: 60,
          target_questions: 20,
          priority: 'HIGH',
          description: 'Solve selected JEE Main problems.',
        },
      ],
    },
    {
      date: '2026-12-25',
      day_number: 8,
      theme: 'Mock & Revision',
      phase: 'PHASE_C',
      tasks: [
        {
          subject: 'Mathematics',
          chapter: 'Matrices and Determinants',
          task_type: 'REVISION',
          title: 'Revise Determinant Properties',
          duration_minutes: 60,
          target_questions: 15,
          priority: 'HIGH',
          description: 'Quick formula revision.',
        },
      ],
    },
  ],
};

describe('AI Plan Importer & Atomic Persistence', () => {
  let testDb: JeeCommandCenterDB;

  beforeEach(async () => {
    testDb = new JeeCommandCenterDB(`planner-db-${Math.random()}`);
    await ensureDatabaseSeeded(testDb);
  });

  it('1. validates and imports a valid AI plan JSON into IndexedDB', async () => {
    const chapters = await testDb.chapters.toArray();
    const res = validateAndPreviewAiPlan(
      JSON.stringify(VALID_SAMPLE_PLAN),
      [],
      chapters,
      360,
    );

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.preview.totalDays).toBe(2);
    expect(res.preview.totalTasks).toBe(3);
    expect(res.preview.physicsTasks).toBe(1);
    expect(res.preview.chemistryTasks).toBe(1);
    expect(res.preview.mathsTasks).toBe(1);
    expect(res.preview.revisionSessions).toBe(1);

    const exec = await executeAiPlanImport(
      {
        mode: 'merge',
        normalizedTasks: res.normalizedTasks,
        normalizedDays: res.normalizedDays,
        todayIso: '2026-12-18',
      },
      testDb,
    );

    expect(exec.addedCount).toBe(3);
    expect(await testDb.plannedTasks.count()).toBe(3);
    expect(await testDb.plannedDays.count()).toBe(2);
  });

  it('2. rejects invalid JSON syntax', async () => {
    const chapters = await testDb.chapters.toArray();
    const res = validateAndPreviewAiPlan('{invalid json', [], chapters);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors[0]).toContain('Invalid JSON syntax');
    }
  });

  it('3. rejects invalid calendar dates and out-of-range dates', async () => {
    const chapters = await testDb.chapters.toArray();
    const badDatePlan = {
      ...VALID_SAMPLE_PLAN,
      daily_plans: [
        {
          ...VALID_SAMPLE_PLAN.daily_plans[0],
          date: '2026-02-30',
        },
      ],
    };
    const res = validateAndPreviewAiPlan(
      JSON.stringify(badDatePlan),
      [],
      chapters,
    );
    expect(res.ok).toBe(false);
  });

  it('4. rejects duplicate tasks inside the same plan', async () => {
    const chapters = await testDb.chapters.toArray();
    const dupPlan = {
      ...VALID_SAMPLE_PLAN,
      daily_plans: [
        {
          ...VALID_SAMPLE_PLAN.daily_plans[0],
          tasks: [
            VALID_SAMPLE_PLAN.daily_plans[0].tasks[0],
            VALID_SAMPLE_PLAN.daily_plans[0].tasks[0],
          ],
        },
      ],
    };
    const res = validateAndPreviewAiPlan(
      JSON.stringify(dupPlan),
      [],
      chapters,
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors.some((e) => e.includes('Duplicate task'))).toBe(true);
    }
  });

  it('5. rejects unknown chapter names', async () => {
    const chapters = await testDb.chapters.toArray();
    const unknownChapterPlan = {
      ...VALID_SAMPLE_PLAN,
      daily_plans: [
        {
          ...VALID_SAMPLE_PLAN.daily_plans[0],
          tasks: [
            {
              ...VALID_SAMPLE_PLAN.daily_plans[0].tasks[0],
              chapter: 'Quantum Teleportation Theory',
            },
          ],
        },
      ],
    };
    const res = validateAndPreviewAiPlan(
      JSON.stringify(unknownChapterPlan),
      [],
      chapters,
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errors[0]).toContain('Unknown Physics chapter');
    }
  });

  it('6. rejects missing required fields', async () => {
    const chapters = await testDb.chapters.toArray();
    const res = validateAndPreviewAiPlan(
      JSON.stringify({ schema_version: '1.0' }),
      [],
      chapters,
    );
    expect(res.ok).toBe(false);
  });

  it('7-10. replace_future replaces future uncompleted tasks while preserving completed tasks and mock history', async () => {
    const chapters = await testDb.chapters.toArray();

    const completedTask: PlannedTask = {
      id: 'done_1',
      planId: 'old',
      date: '2026-12-20',
      originalDate: '2026-12-20',
      subject: 'Physics',
      chapterId: 'phy-11-kinematics',
      chapterName: 'Kinematics',
      title: 'Already Done',
      taskType: 'CONCEPT',
      description: '',
      durationMinutes: 60,
      targetQuestions: 10,
      priority: 'HIGH',
      status: 'COMPLETED',
      completedAt: '2026-12-20T12:00:00.000Z',
      notes: '',
      skipReason: '',
      rescheduleCount: 0,
      createdAt: '2026-12-18T00:00:00.000Z',
      updatedAt: '2026-12-20T12:00:00.000Z',
    };

    const futurePendingTask: PlannedTask = {
      ...completedTask,
      id: 'future_1',
      date: '2026-12-22',
      originalDate: '2026-12-22',
      title: 'Old Future Pending',
      status: 'NOT_STARTED',
      completedAt: null,
    };

    const mock: MockTest = {
      id: 'mock_keep',
      name: 'Preserved Mock',
      date: '2026-12-19',
      physicsMarks: 20,
      chemistryMarks: 20,
      mathematicsMarks: 20,
      totalMarks: 60,
      correctAnswers: 15,
      incorrectAnswers: 0,
      unattemptedQuestions: 60,
      timeSpentMinutes: 180,
      source: 'NTA',
      notes: '',
      mistakeCategories: [],
      markingScheme: { correctMarks: 4, incorrectMarks: -1, unattemptedMarks: 0 },
      createdAt: '2026-12-19T00:00:00.000Z',
      updatedAt: '2026-12-19T00:00:00.000Z',
    };

    await testDb.plannedTasks.bulkPut([completedTask, futurePendingTask]);
    await testDb.mockTests.put(mock);

    const validated = validateAndPreviewAiPlan(
      JSON.stringify(VALID_SAMPLE_PLAN),
      [completedTask, futurePendingTask],
      chapters,
    );
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const exec = await executeAiPlanImport(
      {
        mode: 'replace_future',
        normalizedTasks: validated.normalizedTasks,
        normalizedDays: validated.normalizedDays,
        todayIso: '2026-12-18',
      },
      testDb,
    );

    expect(exec.removedFutureCount).toBe(1);
    expect(await testDb.plannedTasks.get('done_1')).toBeDefined();
    expect(await testDb.plannedTasks.get('future_1')).toBeUndefined();
    expect(await testDb.mockTests.get('mock_keep')).toBeDefined();
  });

  it('8. merge mode skips duplicate tasks and preserves existing tasks', async () => {
    const chapters = await testDb.chapters.toArray();
    const first = validateAndPreviewAiPlan(
      JSON.stringify(VALID_SAMPLE_PLAN),
      [],
      chapters,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    await executeAiPlanImport(
      {
        mode: 'merge',
        normalizedTasks: first.normalizedTasks,
        normalizedDays: first.normalizedDays,
        todayIso: '2026-12-18',
      },
      testDb,
    );

    const second = validateAndPreviewAiPlan(
      JSON.stringify(VALID_SAMPLE_PLAN),
      await testDb.plannedTasks.toArray(),
      chapters,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) return;

    const exec2 = await executeAiPlanImport(
      {
        mode: 'merge',
        normalizedTasks: second.normalizedTasks,
        normalizedDays: second.normalizedDays,
        todayIso: '2026-12-18',
      },
      testDb,
    );
    expect(exec2.addedCount).toBe(0);
    expect(exec2.skippedDuplicates).toBe(3);
  });

  it('12. rolls back atomically if database write fails mid-transaction', async () => {
    const chapters = await testDb.chapters.toArray();
    const existing: PlannedTask = {
      id: 'existing_1',
      planId: 'p1',
      date: '2026-12-20',
      originalDate: '2026-12-20',
      subject: 'Physics',
      chapterId: 'phy-11-kinematics',
      chapterName: 'Kinematics',
      title: 'Existing Task',
      taskType: 'CONCEPT',
      description: '',
      durationMinutes: 60,
      targetQuestions: 10,
      priority: 'HIGH',
      status: 'NOT_STARTED',
      completedAt: null,
      notes: '',
      skipReason: '',
      rescheduleCount: 0,
      createdAt: '2026-12-18T00:00:00.000Z',
      updatedAt: '2026-12-18T00:00:00.000Z',
    };
    await testDb.plannedTasks.put(existing);

    const validated = validateAndPreviewAiPlan(
      JSON.stringify(VALID_SAMPLE_PLAN),
      [existing],
      chapters,
    );
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const spy = vi
      .spyOn(testDb.plannedDays, 'bulkPut')
      .mockRejectedValueOnce(new Error('Simulated IndexedDB failure'));

    await expect(
      executeAiPlanImport(
        {
          mode: 'replace_future',
          normalizedTasks: validated.normalizedTasks,
          normalizedDays: validated.normalizedDays,
          todayIso: '2026-12-18',
        },
        testDb,
      ),
    ).rejects.toThrow('Simulated IndexedDB failure');

    spy.mockRestore();

    // Existing task must still be intact after rollback!
    expect(await testDb.plannedTasks.get('existing_1')).toBeDefined();
    expect(await testDb.plannedTasks.count()).toBe(1);
  });

  it('14. supports full export-import round trip', async () => {
    const chapters = await testDb.chapters.toArray();
    const profile = (await testDb.profile.get('default'))!;
    const validated = validateAndPreviewAiPlan(
      JSON.stringify(VALID_SAMPLE_PLAN),
      [],
      chapters,
    );
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    await executeAiPlanImport(
      {
        mode: 'merge',
        normalizedTasks: validated.normalizedTasks,
        normalizedDays: validated.normalizedDays,
        todayIso: '2026-12-18',
      },
      testDb,
    );

    const exportedJson = exportCurrentPlanAsJson({
      profile,
      plannedTasks: await testDb.plannedTasks.toArray(),
      plannedDays: await testDb.plannedDays.toArray(),
    });

    const revalidated = validateAndPreviewAiPlan(exportedJson, [], chapters);
    expect(revalidated.ok).toBe(true);
    if (!revalidated.ok) return;
    expect(revalidated.preview.totalTasks).toBe(3);
  });
});
