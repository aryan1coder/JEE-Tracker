export const SUBJECTS = ['Physics', 'Chemistry', 'Mathematics'] as const;
export type Subject = (typeof SUBJECTS)[number];

export const CLASS_LEVELS = ['Class 11', 'Class 12'] as const;
export type ClassLevel = (typeof CLASS_LEVELS)[number];

export const CHAPTER_PRIORITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const;
export type ChapterPriority = (typeof CHAPTER_PRIORITIES)[number];

export const CHAPTER_DIFFICULTIES = ['EASY', 'MODERATE', 'HARD'] as const;
export type ChapterDifficulty = (typeof CHAPTER_DIFFICULTIES)[number];

export const SYLLABUS_STATUSES = ['OFFICIAL', 'OUTSIDE_SYLLABUS'] as const;
export type SyllabusStatus = (typeof SYLLABUS_STATUSES)[number];

export const CHAPTER_STATUSES = [
  'NOT STARTED',
  'LEARNING',
  'PRACTICING',
  'REVISED',
  'MASTERED',
] as const;
export type ChapterStatus = (typeof CHAPTER_STATUSES)[number];

export const SUBJECT_LEVELS = ['Weak', 'Moderate', 'Strong'] as const;
export type SubjectLevel = (typeof SUBJECT_LEVELS)[number];

export const MISTAKE_CATEGORIES = [
  'Conceptual gap',
  'Formula forgotten',
  'Calculation error',
  'Question misread',
  'Time pressure',
  'Incorrect guessing',
  'Silly mistake',
  'Unattempted due to lack of knowledge',
] as const;
export type MistakeCategory = (typeof MISTAKE_CATEGORIES)[number];

export const PLANNED_TASK_TYPES = [
  'CONCEPT',
  'LECTURE',
  'PYQ',
  'REVISION',
  'MOCK_TEST',
  'MOCK_ANALYSIS',
  'BACKLOG',
] as const;
export type PlannedTaskType = (typeof PLANNED_TASK_TYPES)[number];

export const PLANNED_TASK_STATUSES = [
  'NOT_STARTED',
  'IN_PROGRESS',
  'COMPLETED',
  'SKIPPED',
  'RESCHEDULED',
] as const;
export type PlannedTaskStatus = (typeof PLANNED_TASK_STATUSES)[number];

export const LECTURE_STATUSES = [
  'NOT_STARTED',
  'IN_PROGRESS',
  'COMPLETED',
  'UNAVAILABLE',
] as const;
export type LectureStatus = (typeof LECTURE_STATUSES)[number];

export type LectureCompletionMode = 'AUTO_THRESHOLD' | 'MANUAL';

export const PREP_PHASES = [
  'PHASE_A',
  'PHASE_B',
  'PHASE_C',
  'PHASE_D',
  'PHASE_E',
] as const;
export type PrepPhase = (typeof PREP_PHASES)[number];

export const PREP_PHASE_LABELS: Record<PrepPhase, string> = {
  PHASE_A: 'Phase A: Foundation & High-Priority Chapters',
  PHASE_B: 'Phase B: Chapter Coverage & PYQs',
  PHASE_C: 'Phase C: Mock Tests & Weak-Topic Repair',
  PHASE_D: 'Phase D: Final Revision',
  PHASE_E: 'Phase E: Exam Readiness & Exam-Day Prep',
};

export interface MarkingScheme {
  correctMarks: number;
  incorrectMarks: number;
  unattemptedMarks: number;
}

export interface Chapter {
  id: string;
  subject: Subject;
  name: string;
  classLevel: ClassLevel;
  priority: ChapterPriority;
  manualPriorityOverride?: ChapterPriority | null;
  syllabusStatus?: SyllabusStatus;
  prerequisites?: string[];
  userDifficulty?: ChapterDifficulty;
  lastStudiedDate?: string | null;
  status: ChapterStatus;
  confidence: number; // 1-5
  pyqsAttempted: number;
  pyqsCorrect: number;
  lastRevisionDate: string | null;
  notes: string;
  updatedAt: string;
}

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  subject: Subject;
  chapterId: string;
  chapterName: string;
  lecturesCompleted: number;
  pyqsAttempted: number;
  pyqsCorrect: number;
  pyqsIncorrect: number;
  revisionSessions: number;
  durationMinutes: number;
  notes: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MockTest {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  physicsMarks: number;
  chemistryMarks: number;
  mathematicsMarks: number;
  totalMarks: number;
  correctAnswers: number;
  incorrectAnswers: number;
  unattemptedQuestions: number;
  timeSpentMinutes: number;
  source: string;
  notes: string;
  mistakeCategories: MistakeCategory[];
  markingScheme: MarkingScheme;
  createdAt: string;
  updatedAt: string;
}

export interface PlannedTask {
  id: string;
  planId: string | null;
  date: string; // YYYY-MM-DD
  originalDate: string; // YYYY-MM-DD
  subject: Subject;
  chapterId: string | null;
  chapterName: string;
  title: string;
  taskType: PlannedTaskType;
  description: string;
  durationMinutes: number;
  targetQuestions: number;
  priority: ChapterPriority;
  status: PlannedTaskStatus;
  completedAt: string | null;
  notes: string;
  skipReason: string;
  rescheduleCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlannedDayMeta {
  date: string; // YYYY-MM-DD
  planId: string | null;
  dayNumber: number | null;
  theme: string;
  phase: PrepPhase | null;
  objective: string;
}

export interface LectureRecord {
  id: string;
  chapterId: string;
  subject: Subject;
  chapterName: string;
  title: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  durationSeconds: number;
  watchedSeconds: number;
  watchedPercentage: number;
  lastPositionSeconds: number;
  status: LectureStatus;
  completionMode?: LectureCompletionMode | null;
  createdAt: string;
  updatedAt: string;
  lastWatchedAt: string | null;
  completedAt: string | null;
}

export interface StudentProfile {
  id: string;
  name: string;
  targetAttempt: string;
  targetScore: number;
  maxScore: number;
  prepStartDate: string;
  prepEndDate: string;
  examDate?: string | null;
  dailyCapacityMinutes?: number;
  lectureCompletionThreshold?: number;
  lastBackupAt?: string | null;
  initialMockBaseline: string;
  subjectLevels: Record<Subject, SubjectLevel>;
  defaultMarkingScheme: MarkingScheme;
  updatedAt: string;
}

export interface BackupPayload {
  schemaVersion: number;
  appName: string;
  exportedAt: string;
  profile: StudentProfile;
  chapters: Chapter[];
  studySessions: StudySession[];
  mockTests: MockTest[];
  plannedTasks?: PlannedTask[];
  plannedDays?: PlannedDayMeta[];
  lectures?: LectureRecord[];
}
