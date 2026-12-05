import { db, type JeeCommandCenterDB } from '../database/db';
import { aiPlanImportSchema } from '../schemas';
import type {
  Chapter,
  PlannedDayMeta,
  PlannedTask,
  PrepPhase,
  Subject,
} from '../types';
import { getDateRangeList, getTodayIsoDate } from '../utils/date';
import { generateId } from '../utils/format';
import { sanitizeText } from '../utils/sanitize';

const CHAPTER_ALIASES: Record<string, string> = {
  'some basic concepts of chemistry': 'Some Basic Concepts in Chemistry',
  'optics': 'Optics (Ray and Wave Optics)',
  'integral calculus': 'Integral Calculus (Indefinite and Definite)',
  'straight lines and circles':
    'Coordinate Geometry: Straight Lines and Circles',
  'conic sections':
    'Coordinate Geometry: Conic Sections (Parabola, Ellipse, Hyperbola)',
  'vector algebra and 3d geometry':
    'Vector Algebra and Three Dimensional Geometry',
  'vectors and 3d': 'Vector Algebra and Three Dimensional Geometry',
};

export function resolveChapterReference(
  subject: Subject,
  chapterInput: string,
  chapters: Chapter[],
): Chapter | null {
  const normalized = chapterInput.trim().toLowerCase();
  const aliased = CHAPTER_ALIASES[normalized]?.toLowerCase() ?? normalized;

  return (
    chapters.find(
      (c) =>
        c.subject === subject &&
        (c.name.toLowerCase() === normalized ||
          c.name.toLowerCase() === aliased),
    ) ?? null
  );
}

export function buildTaskSignature(
  date: string,
  subject: Subject,
  chapterName: string,
  title: string,
): string {
  return `${date}|${subject}|${chapterName.trim().toLowerCase()}|${title.trim().toLowerCase()}`;
}

export interface DailyWorkloadSummary {
  date: string;
  dayNumber: number;
  theme: string;
  taskCount: number;
  totalMinutes: number;
  overCapacity: boolean;
}

export interface AiPlanPreview {
  planId: string;
  title: string;
  targetScore: number;
  startDate: string;
  endDate: string;
  examDate: string | null;
  totalDays: number;
  totalTasks: number;
  physicsTasks: number;
  chemistryTasks: number;
  mathsTasks: number;
  mockTests: number;
  revisionSessions: number;
  dailyWorkload: DailyWorkloadSummary[];
  missingDates: string[];
  duplicateTasksInExisting: number;
  warnings: string[];
}

export type AiPlanValidationResult =
  | { ok: false; errors: string[] }
  | {
      ok: true;
      preview: AiPlanPreview;
      normalizedTasks: PlannedTask[];
      normalizedDays: PlannedDayMeta[];
    };

export function validateAndPreviewAiPlan(
  rawJson: string,
  existingTasks: PlannedTask[],
  chapters: Chapter[],
  dailyCapacityMinutes = 360,
): AiPlanValidationResult {
  if (!rawJson.trim()) {
    return { ok: false, errors: ['Please paste a JSON study plan first.'] };
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      errors: ['Invalid JSON syntax. Please check braces, quotes, and commas.'],
    };
  }

  const zodRes = aiPlanImportSchema.safeParse(parsedRaw);
  if (!zodRes.success) {
    const errors = zodRes.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
      return `${path}: ${issue.message}`;
    });
    return { ok: false, errors };
  }

  const plan = zodRes.data;
  const errors: string[] = [];
  const warnings: string[] = [];

  const seenDates = new Set<string>();
  const seenIds = new Set<string>();
  const seenSignatures = new Set<string>();
  const existingSignatures = new Set(
    existingTasks.map((t) =>
      buildTaskSignature(t.date, t.subject, t.chapterName, t.title),
    ),
  );
  const existingIds = new Set(existingTasks.map((t) => t.id));

  const nowIso = new Date().toISOString();
  const normalizedTasks: PlannedTask[] = [];
  const normalizedDays: PlannedDayMeta[] = [];
  const dailyWorkload: DailyWorkloadSummary[] = [];

  let physicsTasks = 0;
  let chemistryTasks = 0;
  let mathsTasks = 0;
  let mockTests = 0;
  let revisionSessions = 0;
  let duplicateTasksInExisting = 0;

  for (const dp of plan.daily_plans) {
    if (seenDates.has(dp.date)) {
      errors.push(`Duplicate daily_plans entry for date ${dp.date}.`);
      continue;
    }
    seenDates.add(dp.date);

    let dayMinutes = 0;
    for (let idx = 0; idx < dp.tasks.length; idx++) {
      const t = dp.tasks[idx];
      const matchedChapter = resolveChapterReference(
        t.subject,
        t.chapter,
        chapters,
      );

      if (!matchedChapter) {
        errors.push(
          `${dp.date} task #${idx + 1} ("${t.title}"): Unknown ${t.subject} chapter "${t.chapter}" in official syllabus.`,
        );
        continue;
      }

      if (t.id) {
        if (seenIds.has(t.id)) {
          errors.push(`Duplicate task id "${t.id}" inside imported plan.`);
          continue;
        }
        seenIds.add(t.id);
      }

      const sig = buildTaskSignature(
        dp.date,
        t.subject,
        matchedChapter.name,
        t.title,
      );
      if (seenSignatures.has(sig)) {
        errors.push(
          `Duplicate task on ${dp.date}: ${t.subject} — ${matchedChapter.name} — "${t.title}".`,
        );
        continue;
      }
      seenSignatures.add(sig);

      if (
        existingSignatures.has(sig) ||
        (t.id !== undefined && existingIds.has(t.id))
      ) {
        duplicateTasksInExisting += 1;
      }

      if (t.subject === 'Physics') physicsTasks += 1;
      if (t.subject === 'Chemistry') chemistryTasks += 1;
      if (t.subject === 'Mathematics') mathsTasks += 1;
      if (t.task_type === 'MOCK_TEST') mockTests += 1;
      if (t.task_type === 'REVISION') revisionSessions += 1;

      dayMinutes += t.duration_minutes;

      normalizedTasks.push({
        id: t.id ?? generateId('plan_task'),
        planId: plan.plan_id,
        date: dp.date,
        originalDate: dp.date,
        subject: t.subject,
        chapterId: matchedChapter.id,
        chapterName: matchedChapter.name,
        title: sanitizeText(t.title),
        taskType: t.task_type,
        description: sanitizeText(t.description ?? ''),
        durationMinutes: t.duration_minutes,
        targetQuestions: t.target_questions,
        priority: t.priority,
        status: 'NOT_STARTED',
        completedAt: null,
        notes: '',
        skipReason: '',
        rescheduleCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    const overCapacity = dayMinutes > dailyCapacityMinutes;
    if (overCapacity) {
      warnings.push(
        `${dp.date}: Planned ${dayMinutes} min exceeds your daily capacity of ${dailyCapacityMinutes} min.`,
      );
    }

    normalizedDays.push({
      date: dp.date,
      planId: plan.plan_id,
      dayNumber: dp.day_number,
      theme: sanitizeText(dp.theme),
      phase: (dp.phase as PrepPhase | undefined) ?? null,
      objective: sanitizeText(dp.objective ?? dp.theme),
    });

    dailyWorkload.push({
      date: dp.date,
      dayNumber: dp.day_number,
      theme: dp.theme,
      taskCount: dp.tasks.length,
      totalMinutes: dayMinutes,
      overCapacity,
    });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const allDatesInRange = getDateRangeList(plan.start_date, plan.end_date);
  const missingDates = allDatesInRange.filter((d) => !seenDates.has(d));
  if (missingDates.length > 0) {
    warnings.push(
      `${missingDates.length} date(s) between ${plan.start_date} and ${plan.end_date} have no daily_plans entry.`,
    );
  }
  if (duplicateTasksInExisting > 0) {
    warnings.push(
      `${duplicateTasksInExisting} task(s) already exist in your current planner (Merge mode will skip duplicates).`,
    );
  }

  return {
    ok: true,
    preview: {
      planId: plan.plan_id,
      title: plan.title,
      targetScore: plan.target_score,
      startDate: plan.start_date,
      endDate: plan.end_date,
      examDate: plan.exam_date ?? null,
      totalDays: normalizedDays.length,
      totalTasks: normalizedTasks.length,
      physicsTasks,
      chemistryTasks,
      mathsTasks,
      mockTests,
      revisionSessions,
      dailyWorkload: dailyWorkload.sort((a, b) => a.date.localeCompare(b.date)),
      missingDates,
      duplicateTasksInExisting,
      warnings,
    },
    normalizedTasks,
    normalizedDays,
  };
}

export type PlanImportMode = 'replace_future' | 'merge';

export interface ImportExecutionResult {
  addedCount: number;
  skippedDuplicates: number;
  removedFutureCount: number;
}

export async function executeAiPlanImport(
  params: {
    mode: PlanImportMode;
    normalizedTasks: PlannedTask[];
    normalizedDays: PlannedDayMeta[];
    todayIso?: string;
  },
  targetDb: JeeCommandCenterDB = db,
): Promise<ImportExecutionResult> {
  const todayIso = params.todayIso ?? getTodayIsoDate();

  return targetDb.transaction(
    'rw',
    targetDb.plannedTasks,
    targetDb.plannedDays,
    async () => {
      let removedFutureCount = 0;

      if (params.mode === 'replace_future') {
        const allExisting = await targetDb.plannedTasks.toArray();
        const futureUncompletedIds = allExisting
          .filter((t) => t.date >= todayIso && t.status !== 'COMPLETED')
          .map((t) => t.id);

        if (futureUncompletedIds.length > 0) {
          await targetDb.plannedTasks.bulkDelete(futureUncompletedIds);
          removedFutureCount = futureUncompletedIds.length;
        }
      }

      const remainingTasks = await targetDb.plannedTasks.toArray();
      const existingIds = new Set(remainingTasks.map((t) => t.id));
      const existingSigs = new Set(
        remainingTasks.map((t) =>
          buildTaskSignature(t.date, t.subject, t.chapterName, t.title),
        ),
      );

      const toInsert: PlannedTask[] = [];
      let skippedDuplicates = 0;

      for (const task of params.normalizedTasks) {
        const sig = buildTaskSignature(
          task.date,
          task.subject,
          task.chapterName,
          task.title,
        );
        if (existingIds.has(task.id) || existingSigs.has(sig)) {
          skippedDuplicates += 1;
          continue;
        }
        toInsert.push(task);
      }

      if (toInsert.length > 0) {
        await targetDb.plannedTasks.bulkPut(toInsert);
      }
      if (params.normalizedDays.length > 0) {
        await targetDb.plannedDays.bulkPut(params.normalizedDays);
      }

      return {
        addedCount: toInsert.length,
        skippedDuplicates,
        removedFutureCount,
      };
    },
  );
}
