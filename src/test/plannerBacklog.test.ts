import { describe, expect, it } from 'vitest';
import {
  checkDayCapacityWarning,
  completePlannedTask,
  getBacklogTasks,
  reschedulePlannedTask,
} from '../services/plannerService';
import type { PlannedTask } from '../types';

function makeTask(overrides: Partial<PlannedTask> = {}): PlannedTask {
  return {
    id: 't1',
    planId: 'p1',
    date: '2026-12-18',
    originalDate: '2026-12-18',
    subject: 'Physics',
    chapterId: 'phy-11-kinematics',
    chapterName: 'Kinematics',
    title: 'Kinematics PYQs',
    taskType: 'PYQ',
    description: '',
    durationMinutes: 90,
    targetQuestions: 20,
    priority: 'HIGH',
    status: 'NOT_STARTED',
    completedAt: null,
    notes: '',
    skipReason: '',
    rescheduleCount: 0,
    createdAt: '2026-12-18T00:00:00.000Z',
    updatedAt: '2026-12-18T00:00:00.000Z',
    ...overrides,
  };
}

describe('Adaptive Backlog & Rescheduling', () => {
  it('detects past uncompleted tasks in backlog without auto-completing them', () => {
    const pastPending = makeTask({ id: 'past_1', date: '2026-12-18' });
    const pastDone = makeTask({
      id: 'past_done',
      date: '2026-12-18',
      status: 'COMPLETED',
    });
    const futurePending = makeTask({ id: 'future_1', date: '2026-12-22' });

    const backlog = getBacklogTasks(
      [pastPending, pastDone, futurePending],
      '2026-12-20',
    );
    expect(backlog.map((t) => t.id)).toEqual(['past_1']);
  });

  it('preserves originalDate and increments rescheduleCount when rescheduling', () => {
    const task = makeTask({ date: '2026-12-18', originalDate: '2026-12-18' });
    const movedOnce = reschedulePlannedTask(task, '2026-12-20');
    expect(movedOnce.date).toBe('2026-12-20');
    expect(movedOnce.originalDate).toBe('2026-12-18');
    expect(movedOnce.rescheduleCount).toBe(1);
    expect(movedOnce.status).toBe('RESCHEDULED');

    const movedTwice = reschedulePlannedTask(movedOnce, '2026-12-21');
    expect(movedTwice.originalDate).toBe('2026-12-18');
    expect(movedTwice.rescheduleCount).toBe(2);
  });

  it('warns when rescheduling overloads daily capacity', () => {
    const existing = makeTask({ date: '2026-12-20', durationMinutes: 300 });
    const check = checkDayCapacityWarning([existing], '2026-12-20', 360, 90);
    expect(check.overloaded).toBe(true);
    expect(check.totalMinutes).toBe(390);
  });

  it('marks task completed with timestamp', () => {
    const task = makeTask();
    const done = completePlannedTask(task);
    expect(done.status).toBe('COMPLETED');
    expect(done.completedAt).not.toBeNull();
  });
});
