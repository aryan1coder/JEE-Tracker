import { z } from 'zod';
import {
  CHAPTER_DIFFICULTIES,
  CHAPTER_PRIORITIES,
  CHAPTER_STATUSES,
  CLASS_LEVELS,
  LECTURE_STATUSES,
  MISTAKE_CATEGORIES,
  PLANNED_TASK_STATUSES,
  PLANNED_TASK_TYPES,
  PREP_PHASES,
  SUBJECTS,
  SUBJECT_LEVELS,
  SYLLABUS_STATUSES,
} from '../types';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

function isRealCalendarDate(dateStr: string): boolean {
  if (!isoDateRegex.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export const validIsoDateSchema = z
  .string()
  .regex(isoDateRegex, 'Use YYYY-MM-DD date format')
  .refine(isRealCalendarDate, 'Invalid calendar date');

export const subjectSchema = z.enum(SUBJECTS);
export const classLevelSchema = z.enum(CLASS_LEVELS);
export const chapterPrioritySchema = z.enum(CHAPTER_PRIORITIES);
export const chapterDifficultySchema = z.enum(CHAPTER_DIFFICULTIES);
export const syllabusStatusSchema = z.enum(SYLLABUS_STATUSES);
export const chapterStatusSchema = z.enum(CHAPTER_STATUSES);
export const subjectLevelSchema = z.enum(SUBJECT_LEVELS);

const LEGACY_MISTAKE_MAP: Record<string, string> = {
  'Calculation Error': 'Calculation error',
  'Conceptual Gap': 'Conceptual gap',
  'Silly Mistake': 'Silly mistake',
  'Time Pressure': 'Time pressure',
  'Formula Forgotten': 'Formula forgotten',
  'Misread Question': 'Question misread',
};

export const mistakeCategorySchema = z.preprocess(
  (val) =>
    typeof val === 'string' && val in LEGACY_MISTAKE_MAP
      ? LEGACY_MISTAKE_MAP[val]
      : val,
  z.enum(MISTAKE_CATEGORIES),
);
export const plannedTaskTypeSchema = z.enum(PLANNED_TASK_TYPES);
export const plannedTaskStatusSchema = z.enum(PLANNED_TASK_STATUSES);
export const prepPhaseSchema = z.enum(PREP_PHASES);
export const lectureStatusSchema = z.enum(LECTURE_STATUSES);
export const lectureCompletionModeSchema = z.enum(['AUTO_THRESHOLD', 'MANUAL']);

export const markingSchemeSchema = z.object({
  correctMarks: z.number().min(0).max(20),
  incorrectMarks: z.number().min(-10).max(0),
  unattemptedMarks: z.number().min(-5).max(5),
});

export const chapterSchema = z
  .object({
    id: z.string().min(1),
    subject: subjectSchema,
    name: z.string().trim().min(1).max(160),
    classLevel: classLevelSchema,
    priority: chapterPrioritySchema,
    manualPriorityOverride: chapterPrioritySchema.nullable().optional(),
    syllabusStatus: syllabusStatusSchema.optional().default('OFFICIAL'),
    prerequisites: z.array(z.string()).optional().default([]),
    userDifficulty: chapterDifficultySchema.optional().default('MODERATE'),
    lastStudiedDate: validIsoDateSchema.nullable().optional().default(null),
    status: chapterStatusSchema,
    confidence: z.number().int().min(1).max(5),
    pyqsAttempted: z.number().int().min(0).max(10000),
    pyqsCorrect: z.number().int().min(0).max(10000),
    lastRevisionDate: validIsoDateSchema.nullable(),
    notes: z.string().max(2000),
    updatedAt: z.string().min(1),
  })
  .refine((data) => data.pyqsCorrect <= data.pyqsAttempted, {
    message: 'PYQs correct cannot exceed PYQs attempted',
    path: ['pyqsCorrect'],
  });

export const studySessionInputSchema = z
  .object({
    date: validIsoDateSchema,
    subject: subjectSchema,
    chapterId: z.string().min(1, 'Select a chapter'),
    chapterName: z.string().trim().min(1),
    lecturesCompleted: z.number().int().min(0).max(50),
    pyqsAttempted: z.number().int().min(0).max(1000),
    pyqsCorrect: z.number().int().min(0).max(1000),
    pyqsIncorrect: z.number().int().min(0).max(1000),
    revisionSessions: z.number().int().min(0).max(50),
    durationMinutes: z.number().int().min(0).max(1440),
    notes: z.string().max(2000),
    completed: z.boolean(),
  })
  .refine(
    (data) => data.pyqsCorrect + data.pyqsIncorrect <= data.pyqsAttempted,
    {
      message: 'Correct + Incorrect PYQs cannot exceed Attempted PYQs',
      path: ['pyqsIncorrect'],
    },
  );

export const studySessionSchema = studySessionInputSchema.safeExtend({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const mockTestInputSchema = z
  .object({
    name: z.string().trim().min(1, 'Test name is required').max(120),
    date: validIsoDateSchema,
    physicsMarks: z.number().min(-100).max(300),
    chemistryMarks: z.number().min(-100).max(300),
    mathematicsMarks: z.number().min(-100).max(300),
    totalMarks: z.number().min(-300).max(900),
    correctAnswers: z.number().int().min(0).max(300),
    incorrectAnswers: z.number().int().min(0).max(300),
    unattemptedQuestions: z.number().int().min(0).max(300),
    timeSpentMinutes: z.number().int().min(1).max(600),
    source: z.string().trim().min(1, 'Test source is required').max(100),
    notes: z.string().max(2000),
    mistakeCategories: z.array(mistakeCategorySchema),
    markingScheme: markingSchemeSchema,
  })
  .refine(
    (data) =>
      Math.abs(
        data.physicsMarks +
          data.chemistryMarks +
          data.mathematicsMarks -
          data.totalMarks,
      ) < 0.01,
    {
      message:
        'Total marks must equal Physics + Chemistry + Mathematics marks',
      path: ['totalMarks'],
    },
  )
  .refine(
    (data) =>
      data.correctAnswers +
        data.incorrectAnswers +
        data.unattemptedQuestions >
      0,
    {
      message: 'Total questions (correct + incorrect + unattempted) must be > 0',
      path: ['correctAnswers'],
    },
  )
  .refine(
    (data) => {
      const expectedTotal =
        data.correctAnswers * data.markingScheme.correctMarks +
        data.incorrectAnswers * data.markingScheme.incorrectMarks +
        data.unattemptedQuestions * data.markingScheme.unattemptedMarks;
      return Math.abs(expectedTotal - data.totalMarks) < 0.01;
    },
    {
      message:
        'Total marks do not match (Correct × +Marks) + (Incorrect × -Marks) + (Unattempted × 0)',
      path: ['totalMarks'],
    },
  );

export const mockTestSchema = mockTestInputSchema.safeExtend({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const plannedTaskSchema = z.object({
  id: z.string().min(1),
  planId: z.string().nullable(),
  date: validIsoDateSchema,
  originalDate: validIsoDateSchema,
  subject: subjectSchema,
  chapterId: z.string().nullable(),
  chapterName: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1, 'Task title is required').max(200),
  taskType: plannedTaskTypeSchema,
  description: z.string().max(2000),
  durationMinutes: z.number().int().min(1).max(720),
  targetQuestions: z.number().int().min(0).max(500),
  priority: chapterPrioritySchema,
  status: plannedTaskStatusSchema,
  completedAt: z.string().nullable(),
  notes: z.string().max(2000),
  skipReason: z.string().max(500),
  rescheduleCount: z.number().int().min(0).max(100),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const plannedDayMetaSchema = z.object({
  date: validIsoDateSchema,
  planId: z.string().nullable(),
  dayNumber: z.number().int().min(1).max(1000).nullable(),
  theme: z.string().max(200),
  phase: prepPhaseSchema.nullable(),
  objective: z.string().max(500),
});

export const aiPlanTaskSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  subject: subjectSchema,
  chapter: z.string().trim().min(1, 'Chapter is required').max(200),
  task_type: plannedTaskTypeSchema,
  title: z.string().trim().min(1, 'Task title is required').max(200),
  duration_minutes: z
    .number()
    .int()
    .min(1, 'Duration must be at least 1 minute')
    .max(720, 'Single task duration cannot exceed 720 minutes (12h)'),
  target_questions: z
    .number()
    .int()
    .min(0, 'Target questions cannot be negative')
    .max(500, 'Target questions cannot exceed 500'),
  priority: chapterPrioritySchema,
  description: z.string().max(2000).optional().default(''),
});

export const aiPlanDailyPlanSchema = z.object({
  date: validIsoDateSchema,
  day_number: z.number().int().min(1).max(1000),
  theme: z.string().trim().min(1, 'Day theme is required').max(200),
  phase: prepPhaseSchema.optional(),
  objective: z.string().max(500).optional(),
  tasks: z.array(aiPlanTaskSchema),
});

export const aiPlanImportSchema = z
  .object({
    schema_version: z.literal('1.0', {
      message: 'Unsupported schema_version. Expected "1.0".',
    }),
    plan_id: z.string().trim().min(1, 'plan_id is required').max(120),
    title: z.string().trim().min(1, 'Plan title is required').max(200),
    target_score: z.number().int().min(1).max(300),
    start_date: validIsoDateSchema,
    end_date: validIsoDateSchema,
    exam_date: validIsoDateSchema.nullable().optional().default(null),
    timezone: z.string().trim().min(1).max(80).default('Asia/Kolkata'),
    daily_plans: z
      .array(aiPlanDailyPlanSchema)
      .min(1, 'daily_plans must include at least one day'),
  })
  .refine((data) => data.start_date <= data.end_date, {
    message: 'start_date must be on or before end_date',
    path: ['end_date'],
  })
  .refine(
    (data) =>
      data.daily_plans.every(
        (dp) => dp.date >= data.start_date && dp.date <= data.end_date,
      ),
    {
      message:
        'All daily_plans dates must fall within start_date and end_date',
      path: ['daily_plans'],
    },
  );

export const studentProfileSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().trim().min(1).max(80),
    targetAttempt: z.string().trim().min(1).max(60),
    targetScore: z.number().int().min(1).max(300),
    maxScore: z.number().int().min(100).max(900),
    prepStartDate: validIsoDateSchema,
    prepEndDate: validIsoDateSchema,
    examDate: validIsoDateSchema.nullable().optional(),
    dailyCapacityMinutes: z.number().int().min(60).max(960).optional(),
    lectureCompletionThreshold: z.number().int().min(50).max(100).optional(),
    lastBackupAt: z.string().nullable().optional(),
    initialMockBaseline: z.string().trim().min(1).max(80),
    subjectLevels: z.object({
      Physics: subjectLevelSchema,
      Chemistry: subjectLevelSchema,
      Mathematics: subjectLevelSchema,
    }),
    defaultMarkingScheme: markingSchemeSchema,
    updatedAt: z.string().min(1),
  })
  .refine((data) => data.targetScore <= data.maxScore, {
    message: 'Target score cannot exceed max score',
    path: ['targetScore'],
  })
  .refine((data) => data.prepStartDate <= data.prepEndDate, {
    message: 'Preparation start date must be on or before end date',
    path: ['prepEndDate'],
  });

export const lectureRecordSchema = z.object({
  id: z.string().min(1),
  chapterId: z.string().min(1),
  subject: subjectSchema,
  chapterName: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1, 'Lecture title is required').max(200),
  youtubeUrl: z.string().trim().min(1, 'YouTube URL is required').max(500),
  youtubeVideoId: z
    .string()
    .regex(/^[A-Za-z0-9_-]{11}$/, 'Invalid YouTube video ID'),
  durationSeconds: z.number().min(0).max(86400),
  watchedSeconds: z.number().min(0).max(86400),
  watchedPercentage: z.number().min(0).max(100),
  lastPositionSeconds: z.number().min(0).max(86400),
  status: lectureStatusSchema,
  completionMode: lectureCompletionModeSchema.nullable().optional().default(null),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  lastWatchedAt: z.string().nullable(),
  completedAt: z.string().nullable(),
});

export const backupPayloadSchema = z.object({
  schemaVersion: z.number().int().min(1).max(3),
  appName: z.literal('JEE COMMAND CENTER 2027'),
  exportedAt: z.string().min(1),
  profile: studentProfileSchema,
  chapters: z.array(chapterSchema),
  studySessions: z.array(studySessionSchema),
  mockTests: z.array(mockTestSchema),
  plannedTasks: z.array(plannedTaskSchema).optional().default([]),
  plannedDays: z.array(plannedDayMetaSchema).optional().default([]),
  lectures: z.array(lectureRecordSchema).optional().default([]),
});
