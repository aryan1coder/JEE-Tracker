import type { PlannedTask } from '../types';
import { roundTo } from '../utils/format';

export function isTaskPendingOrActive(task: PlannedTask): boolean {
  return (
    task.status === 'NOT_STARTED' ||
    task.status === 'IN_PROGRESS' ||
    task.status === 'RESCHEDULED'
  );
}

export function getBacklogTasks(
  tasks: PlannedTask[],
  todayIso: string,
): PlannedTask[] {
  return tasks
    .filter(
      (t) =>
        (t.date < todayIso &&
          (t.status === 'NOT_STARTED' || t.status === 'IN_PROGRESS')) ||
        t.status === 'RESCHEDULED',
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function reschedulePlannedTask(
  task: PlannedTask,
  targetDate: string,
): PlannedTask {
  return {
    ...task,
    date: targetDate,
    originalDate: task.originalDate || task.date,
    status: 'RESCHEDULED',
    rescheduleCount: task.rescheduleCount + 1,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Completes a planned task. Completing a task never auto-marks its chapter MASTERED.
 */
export function completePlannedTask(task: PlannedTask): PlannedTask {
  const nowIso = new Date().toISOString();
  return {
    ...task,
    status: 'COMPLETED',
    completedAt: nowIso,
    updatedAt: nowIso,
  };
}

export function checkDayCapacityWarning(
  tasks: PlannedTask[],
  targetDate: string,
  dailyCapacityMinutes: number,
  additionalMinutes = 0,
): {
  overloaded: boolean;
  totalMinutes: number;
  capacityMinutes: number;
} {
  const dayMinutes = tasks
    .filter((t) => t.date === targetDate && t.status !== 'SKIPPED')
    .reduce((sum, t) => sum + t.durationMinutes, 0);

  const totalMinutes = dayMinutes + additionalMinutes;
  return {
    overloaded: totalMinutes > dailyCapacityMinutes,
    totalMinutes,
    capacityMinutes: dailyCapacityMinutes,
  };
}

export function getDayCompletionMetrics(tasks: PlannedTask[]): {
  total: number;
  completed: number;
  remaining: number;
  completionPercent: number;
  totalMinutes: number;
  totalQuestions: number;
} {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
  const remaining = tasks.filter((t) => isTaskPendingOrActive(t)).length;
  const totalMinutes = tasks.reduce((s, t) => s + t.durationMinutes, 0);
  const totalQuestions = tasks.reduce((s, t) => s + t.targetQuestions, 0);

  return {
    total,
    completed,
    remaining,
    completionPercent: total > 0 ? roundTo((completed / total) * 100, 1) : 0,
    totalMinutes,
    totalQuestions,
  };
}
