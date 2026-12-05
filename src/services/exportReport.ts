import type {
  Chapter,
  LectureRecord,
  MockTest,
  PlannedDayMeta,
  PlannedTask,
  StudentProfile,
  StudySession,
} from '../types';
import { getTodayIsoDate } from '../utils/date';
import { formatDuration } from '../utils/format';
import { escapeCsvCell } from '../utils/sanitize';
import {
  getMistakeCategoryCounts,
  getPyqPerformanceSummary,
  getSubjectChapterProgress,
  getWeakChapterRankings,
} from './analytics';
import {
  aggregateLecturesSummary,
  formatVideoTime,
} from './lectureProgress';
import {
  calculateMockMetrics,
  calculateMockSummary,
  sortMocksByDateAsc,
  sortMocksByDateDesc,
} from './mockCalculations';
import { getBacklogTasks } from './plannerService';

export const CHATGPT_ANALYSIS_PROMPT =
  "Analyze this JEE preparation data. Identify weaknesses, recurring mistakes, unrealistic targets and improvement trends. Recommend the next day's study plan based only on the supplied data. Do not invent missing information.";

export interface ExportDataBundle {
  profile: StudentProfile;
  chapters: Chapter[];
  studySessions: StudySession[];
  mockTests: MockTest[];
  plannedTasks?: PlannedTask[];
  lectures?: LectureRecord[];
}

export interface ExportFilterOptions {
  mode: 'complete' | 'latest-mock';
  startDate?: string;
  endDate?: string;
}

function filterByDateRange<T extends { date: string }>(
  items: T[],
  startDate?: string,
  endDate?: string,
): T[] {
  return items.filter((item) => {
    if (startDate && item.date < startDate) return false;
    if (endDate && item.date > endDate) return false;
    return true;
  });
}

export function generateChatGptMarkdownReport(
  data: ExportDataBundle,
  options: ExportFilterOptions = { mode: 'complete' },
): string {
  const filteredSessions = filterByDateRange(
    data.studySessions,
    options.startDate,
    options.endDate,
  ).sort((a, b) => b.date.localeCompare(a.date));

  const allMocksSortedDesc = sortMocksByDateDesc(data.mockTests);
  const filteredMocks =
    options.mode === 'latest-mock'
      ? allMocksSortedDesc.slice(0, 1)
      : filterByDateRange(
          allMocksSortedDesc,
          options.startDate,
          options.endDate,
        );

  const subjectProgress = getSubjectChapterProgress(data.chapters);
  const mockSummary = calculateMockSummary(filteredMocks);
  const pyqSummary = getPyqPerformanceSummary(filteredSessions, data.chapters);
  const mistakes = getMistakeCategoryCounts(filteredMocks);
  const weakChapters = getWeakChapterRankings(data.chapters, 12);
  const pendingSessions = filteredSessions.filter((s) => !s.completed);

  // Recent improvements: compare last 2 mocks if available
  const ascMocks = sortMocksByDateAsc(filteredMocks);
  let improvementText = 'Insufficient mock test history (need at least 2 mocks) to measure score trend.';
  if (ascMocks.length >= 2) {
    const prev = ascMocks[ascMocks.length - 2];
    const curr = ascMocks[ascMocks.length - 1];
    const diff = curr.totalMarks - prev.totalMarks;
    const prevAcc = calculateMockMetrics(prev).accuracyPercent;
    const currAcc = calculateMockMetrics(curr).accuracyPercent;
    const accDiff = (currAcc - prevAcc).toFixed(1);
    improvementText = `Latest mock (${curr.name}, ${curr.date}) vs previous (${prev.name}, ${prev.date}): Score change ${diff >= 0 ? '+' : ''}${diff} marks (${prev.totalMarks} -> ${curr.totalMarks}), Accuracy change ${Number(accDiff) >= 0 ? '+' : ''}${accDiff}% (${prevAcc}% -> ${currAcc}%).`;
  }

  const lines: string[] = [];
  lines.push('# JEE COMMAND CENTER 2027 — PREPARATION REPORT');
  lines.push('');
  lines.push('## AI Analysis Instruction');
  lines.push(`> ${CHATGPT_ANALYSIS_PROMPT}`);
  lines.push('');
  lines.push(`Report Mode: ${options.mode === 'latest-mock' ? 'Latest Mock Focus' : 'Complete Preparation Report'}`);
  if (options.startDate || options.endDate) {
    lines.push(`Date Filter: ${options.startDate ?? 'Start'} to ${options.endDate ?? 'Present'}`);
  }
  lines.push('');

  // 1. Student profile
  lines.push('## 1. Student Profile');
  lines.push(`- Name: ${data.profile.name}`);
  lines.push(`- Target Attempt: ${data.profile.targetAttempt}`);
  lines.push(`- Initial Mock Baseline: ${data.profile.initialMockBaseline}`);
  lines.push(
    `- Self-Assessed Subject Levels: Physics (${data.profile.subjectLevels.Physics}), Chemistry (${data.profile.subjectLevels.Chemistry}), Mathematics (${data.profile.subjectLevels.Mathematics})`,
  );
  lines.push('');

  // 2. Preparation period
  lines.push('## 2. Preparation Period');
  lines.push(`- Start Date: ${data.profile.prepStartDate}`);
  lines.push(`- End Date: ${data.profile.prepEndDate}`);
  lines.push(
    `- Confirmed Exam Date: ${data.profile.examDate ?? 'Not confirmed'}`,
  );
  lines.push(
    `- Daily Study Capacity: ${data.profile.dailyCapacityMinutes ?? 360} minutes`,
  );
  lines.push('');

  // 3. Target score
  lines.push('## 3. Target Score');
  lines.push(`- Target: ${data.profile.targetScore} / ${data.profile.maxScore}`);
  lines.push(
    `- Default Marking Scheme: +${data.profile.defaultMarkingScheme.correctMarks} correct, ${data.profile.defaultMarkingScheme.incorrectMarks} incorrect, ${data.profile.defaultMarkingScheme.unattemptedMarks} unattempted`,
  );
  lines.push('');

  // 4. Daily study history
  lines.push('## 4. Daily Study History');
  if (filteredSessions.length === 0) {
    lines.push('No study sessions recorded in this range.');
  } else {
    const totalStudyMins = filteredSessions.reduce((s, x) => s + x.durationMinutes, 0);
    const completedCount = filteredSessions.filter((s) => s.completed).length;
    lines.push(
      `Total Sessions: ${filteredSessions.length} (Completed: ${completedCount}, Pending: ${filteredSessions.length - completedCount}) | Total Time: ${formatDuration(totalStudyMins)}`,
    );
    lines.push('');
    for (const s of filteredSessions.slice(0, 40)) {
      lines.push(
        `- [${s.completed ? 'DONE' : 'PENDING'}] ${s.date} | ${s.subject} — ${s.chapterName} | ${formatDuration(s.durationMinutes)} | Lectures: ${s.lecturesCompleted}, PYQs: ${s.pyqsAttempted} (${s.pyqsCorrect}✓ / ${s.pyqsIncorrect}✗), Revisions: ${s.revisionSessions}${s.notes ? ` | Notes: ${s.notes}` : ''}`,
      );
    }
    if (filteredSessions.length > 40) {
      lines.push(`- ...and ${filteredSessions.length - 40} older sessions.`);
    }
  }
  lines.push('');

  // 5. Subject-wise progress
  lines.push('## 5. Subject-wise Progress');
  for (const sp of subjectProgress) {
    lines.push(
      `- ${sp.subject}: ${sp.completed}/${sp.total} chapters revised/mastered (${sp.completionPercent}%), ${sp.inProgress} in progress, ${sp.notStarted} not started, ${sp.mastered} mastered.`,
    );
  }
  lines.push('');

  // 6. Chapter-wise statuses (ALL canonical & preserved chapters so summary and detail counts always match)
  lines.push('## 6. Chapter-wise Statuses');
  if (data.chapters.length === 0) {
    lines.push('No chapters in database.');
  } else {
    lines.push(`Total Chapters Listed: ${data.chapters.length}`);
    for (const ch of data.chapters) {
      const sylTag =
        ch.syllabusStatus === 'OUTSIDE_SYLLABUS' ? ' [Outside Syllabus]' : '';
      lines.push(
        `- ${ch.subject} (${ch.classLevel}) | ${ch.name}${sylTag} | Priority: ${ch.priority} | Status: ${ch.status} | Confidence: ${ch.confidence}/5 | PYQs: ${ch.pyqsCorrect}/${ch.pyqsAttempted}${ch.lastRevisionDate ? ` | Last Revised: ${ch.lastRevisionDate}` : ''}`,
      );
    }
  }
  lines.push('');

  // 7. PYQ performance
  lines.push('## 7. PYQ Performance');
  lines.push(
    `- Study Session PYQs: ${pyqSummary.sessionPyqsAttempted} attempted, ${pyqSummary.sessionPyqsCorrect} correct, ${pyqSummary.sessionPyqsIncorrect} incorrect (Accuracy: ${pyqSummary.sessionPyqAccuracy !== null ? `${pyqSummary.sessionPyqAccuracy}%` : 'No data'})`,
  );
  lines.push(
    `- Chapter Cumulative PYQs: ${pyqSummary.chapterPyqsAttempted} attempted, ${pyqSummary.chapterPyqsCorrect} correct (Accuracy: ${pyqSummary.chapterPyqAccuracy !== null ? `${pyqSummary.chapterPyqAccuracy}%` : 'No data'})`,
  );
  lines.push('');

  // 8. Mock test history
  lines.push('## 8. Mock Test History');
  if (filteredMocks.length === 0) {
    lines.push('No mock tests recorded yet.');
  } else {
    lines.push(
      `Mocks Count: ${mockSummary.count} | Latest: ${mockSummary.latestScore} | Highest: ${mockSummary.highestScore} | Average: ${mockSummary.averageScore}`,
    );
    lines.push('');
    for (const m of filteredMocks) {
      const metrics = calculateMockMetrics(m);
      lines.push(
        `- ${m.date} | ${m.name} (${m.source}) | Total: ${m.totalMarks} (P: ${m.physicsMarks}, C: ${m.chemistryMarks}, M: ${m.mathematicsMarks}) | Correct: ${m.correctAnswers}, Incorrect: ${m.incorrectAnswers}, Unattempted: ${m.unattemptedQuestions} | Accuracy: ${metrics.accuracyPercent}% | Negative Marks: -${metrics.negativeMarks} | Attempt Rate: ${metrics.attemptRatePercent}% | Time: ${m.timeSpentMinutes}m${m.notes ? ` | Notes: ${m.notes}` : ''}`,
      );
    }
  }
  lines.push('');

  // 9. Accuracy
  lines.push('## 9. Accuracy');
  lines.push(
    `- Average Mock Accuracy: ${mockSummary.averageAccuracy !== null ? `${mockSummary.averageAccuracy}%` : 'No mock data'}`,
  );
  lines.push(
    `- Study PYQ Accuracy: ${pyqSummary.sessionPyqAccuracy !== null ? `${pyqSummary.sessionPyqAccuracy}%` : 'No PYQ data'}`,
  );
  lines.push('');

  // 10. Repeated mistakes
  lines.push('## 10. Repeated Mistakes');
  if (mistakes.length === 0) {
    lines.push('No mock test mistake categories logged yet.');
  } else {
    for (const mk of mistakes) {
      lines.push(`- ${mk.category}: ${mk.count} mock(s)`);
    }
  }
  lines.push('');

  // 11. Weak chapters
  lines.push('## 11. Weak Chapters');
  if (weakChapters.length === 0) {
    lines.push('No weak chapters flagged yet.');
  } else {
    for (const wc of weakChapters) {
      lines.push(
        `- [${wc.basis}] ${wc.chapter.subject} — ${wc.chapter.name}: ${wc.reason}`,
      );
    }
  }
  lines.push('');

  // 12. Recent improvements
  lines.push('## 12. Recent Improvements');
  lines.push(`- ${improvementText}`);
  lines.push('');

  // 13. Pending targets
  lines.push('## 13. Pending Targets');
  if (pendingSessions.length === 0) {
    lines.push('No pending study tasks in the selected range.');
  } else {
    for (const p of pendingSessions) {
      lines.push(
        `- ${p.date} | ${p.subject} — ${p.chapterName} (${formatDuration(p.durationMinutes)})`,
      );
    }
  }
  lines.push('');

  // 14. YouTube Lecture Progress
  const lectures = data.lectures ?? [];
  const lecSummary = aggregateLecturesSummary(lectures);
  lines.push('## 14. YouTube Lecture Progress');
  lines.push(
    'Note: Watching a lecture is tracked separately from PYQ practice and does not prove conceptual mastery.',
  );
  if (lectures.length === 0) {
    lines.push('No YouTube lectures added yet.');
  } else {
    lines.push(
      `Total Lectures: ${lecSummary.totalLectures} | Completed: ${lecSummary.completedLectures} | In Progress: ${lecSummary.inProgressLectures} | Overall Watched: ${lecSummary.overallWatchedPercentage}%`,
    );
    for (const l of lectures) {
      lines.push(
        `- ${l.subject} | ${l.chapterName} | "${l.title}" | Status: ${l.status}${l.completionMode ? ` (${l.completionMode})` : ''} | Watched: ${l.watchedPercentage}% | Last Pos: ${formatVideoTime(l.lastPositionSeconds)}`,
      );
    }
  }

  return lines.join('\n');
}

export function generateChatGptJsonReport(
  data: ExportDataBundle,
  options: ExportFilterOptions = { mode: 'complete' },
): string {
  const filteredSessions = filterByDateRange(
    data.studySessions,
    options.startDate,
    options.endDate,
  );
  const allMocksDesc = sortMocksByDateDesc(data.mockTests);
  const filteredMocks =
    options.mode === 'latest-mock'
      ? allMocksDesc.slice(0, 1)
      : filterByDateRange(allMocksDesc, options.startDate, options.endDate);

  const payload = {
    instruction: CHATGPT_ANALYSIS_PROMPT,
    generatedAt: new Date().toISOString(),
    mode: options.mode,
    dateRange: {
      startDate: options.startDate ?? null,
      endDate: options.endDate ?? null,
    },
    studentProfile: data.profile,
    subjectProgress: getSubjectChapterProgress(data.chapters),
    pyqPerformance: getPyqPerformanceSummary(filteredSessions, data.chapters),
    mockSummary: calculateMockSummary(filteredMocks),
    repeatedMistakes: getMistakeCategoryCounts(filteredMocks),
    weakChapters: getWeakChapterRankings(data.chapters, 15).map((w) => ({
      subject: w.chapter.subject,
      name: w.chapter.name,
      status: w.chapter.status,
      confidence: w.chapter.confidence,
      pyqAccuracy: w.pyqAccuracy,
      reason: w.reason,
      basis: w.basis,
    })),
    pendingTargets: filteredSessions.filter((s) => !s.completed),
    dailyStudyHistory: filteredSessions,
    mockTestHistory: filteredMocks.map((m) => ({
      ...m,
      calculatedMetrics: calculateMockMetrics(m),
    })),
    lectureSummary: aggregateLecturesSummary(data.lectures ?? []),
    lectures: data.lectures ?? [],
    chapters: data.chapters,
  };

  return JSON.stringify(payload, null, 2);
}

export function generateStudySessionsCsv(sessions: StudySession[]): string {
  const header = [
    'Date',
    'Subject',
    'Chapter',
    'Status',
    'Duration (min)',
    'Lectures',
    'PYQs Attempted',
    'PYQs Correct',
    'PYQs Incorrect',
    'Revisions',
    'Notes',
  ].join(',');

  const rows = sessions.map((s) =>
    [
      escapeCsvCell(s.date),
      escapeCsvCell(s.subject),
      escapeCsvCell(s.chapterName),
      escapeCsvCell(s.completed ? 'Completed' : 'Pending'),
      escapeCsvCell(s.durationMinutes),
      escapeCsvCell(s.lecturesCompleted),
      escapeCsvCell(s.pyqsAttempted),
      escapeCsvCell(s.pyqsCorrect),
      escapeCsvCell(s.pyqsIncorrect),
      escapeCsvCell(s.revisionSessions),
      escapeCsvCell(s.notes),
    ].join(','),
  );

  return [header, ...rows].join('\n');
}

export function generateMockTestsCsv(mocks: MockTest[]): string {
  const header = [
    'Date',
    'Name',
    'Source',
    'Total Marks',
    'Physics',
    'Chemistry',
    'Mathematics',
    'Correct',
    'Incorrect',
    'Unattempted',
    'Accuracy (%)',
    'Negative Marks',
    'Time (min)',
    'Mistakes',
    'Notes',
  ].join(',');

  const rows = mocks.map((m) => {
    const metrics = calculateMockMetrics(m);
    return [
      escapeCsvCell(m.date),
      escapeCsvCell(m.name),
      escapeCsvCell(m.source),
      escapeCsvCell(m.totalMarks),
      escapeCsvCell(m.physicsMarks),
      escapeCsvCell(m.chemistryMarks),
      escapeCsvCell(m.mathematicsMarks),
      escapeCsvCell(m.correctAnswers),
      escapeCsvCell(m.incorrectAnswers),
      escapeCsvCell(m.unattemptedQuestions),
      escapeCsvCell(metrics.accuracyPercent),
      escapeCsvCell(metrics.negativeMarks),
      escapeCsvCell(m.timeSpentMinutes),
      escapeCsvCell(m.mistakeCategories.join('; ')),
      escapeCsvCell(m.notes),
    ].join(',');
  });

  return [header, ...rows].join('\n');
}

export function generateChaptersCsv(chapters: Chapter[]): string {
  const header = [
    'Subject',
    'Class',
    'Chapter',
    'Priority',
    'Status',
    'Confidence',
    'PYQs Attempted',
    'PYQs Correct',
    'Last Revision',
    'Notes',
  ].join(',');

  const rows = chapters.map((c) =>
    [
      escapeCsvCell(c.subject),
      escapeCsvCell(c.classLevel),
      escapeCsvCell(c.name),
      escapeCsvCell(c.priority),
      escapeCsvCell(c.status),
      escapeCsvCell(c.confidence),
      escapeCsvCell(c.pyqsAttempted),
      escapeCsvCell(c.pyqsCorrect),
      escapeCsvCell(c.lastRevisionDate ?? ''),
      escapeCsvCell(c.notes),
    ].join(','),
  );

  return [header, ...rows].join('\n');
}


export function generateChatGptPlanRequestPrompt(data: {
  profile: StudentProfile;
  chapters: Chapter[];
  mockTests: MockTest[];
  plannedTasks: PlannedTask[];
}): string {
  const todayIso = getTodayIsoDate();
  const backlog = getBacklogTasks(data.plannedTasks, todayIso);
  const mockSummary = calculateMockSummary(data.mockTests);
  const dailyHours = ((data.profile.dailyCapacityMinutes ?? 360) / 60).toFixed(1);

  const chapterListText = data.chapters
    .map(
      (c) =>
        `- ${c.subject} | ${c.name} (${c.classLevel}) | Status: ${c.status} | Priority: ${c.priority} | Confidence: ${c.confidence}/5 | PYQs: ${c.pyqsCorrect}/${c.pyqsAttempted}`,
    )
    .join('\n');

  const backlogText =
    backlog.length === 0
      ? 'None'
      : backlog
          .slice(0, 20)
          .map(
            (b) =>
              `- ${b.date} (orig ${b.originalDate}): [${b.subject}] ${b.chapterName} — ${b.title} (${b.durationMinutes}m)`,
          )
          .join('\n');

  return [
    'Generate a complete, realistic, date-wise JEE Main 2027 study plan as STRICT VALID JSON ONLY (no markdown prose outside the JSON block).',
    '',
    'STUDENT PROFILE & CONSTRAINTS:',
    `- Name: ${data.profile.name}`,
    `- Target Attempt: ${data.profile.targetAttempt}`,
    `- Target Score: ${data.profile.targetScore}/${data.profile.maxScore}`,
    `- Subject Levels: Physics (${data.profile.subjectLevels.Physics}), Chemistry (${data.profile.subjectLevels.Chemistry}), Mathematics (${data.profile.subjectLevels.Mathematics})`,
    `- Daily Study Capacity: ${dailyHours} hours (${data.profile.dailyCapacityMinutes ?? 360} minutes/day)`,
    `- Preparation Window: ${data.profile.prepStartDate} to ${data.profile.prepEndDate}`,
    `- Confirmed Exam Date: ${data.profile.examDate ?? 'Not yet confirmed (keep exam_date: null)'}`,
    `- Existing Planned Tasks Count: ${data.plannedTasks.length}`,
    `- Mock History: ${mockSummary.count} test(s), Latest: ${mockSummary.latestScore ?? 'None'}, Highest: ${mockSummary.highestScore ?? 'None'}`,
    '',
    'CURRENT BACKLOG:',
    backlogText,
    '',
    'OFFICIAL SYLLABUS & ACTUAL CHAPTER STATUS (use ONLY these exact chapter names):',
    chapterListText,
    '',
    'REQUIRED JSON SCHEMA (schema_version "1.0"):',
    `{
  "schema_version": "1.0",
  "plan_id": "jee-main-2027-plan-001",
  "title": "JEE Main January 2027 Preparation",
  "target_score": ${data.profile.targetScore},
  "start_date": "${data.profile.prepStartDate}",
  "end_date": "${data.profile.prepEndDate}",
  "exam_date": ${data.profile.examDate ? `"${data.profile.examDate}"` : 'null'},
  "timezone": "Asia/Kolkata",
  "daily_plans": [
    {
      "date": "${data.profile.prepStartDate}",
      "day_number": 1,
      "theme": "Foundation",
      "phase": "PHASE_A",
      "tasks": [
        {
          "subject": "Physics",
          "chapter": "Units and Measurements",
          "task_type": "CONCEPT",
          "title": "Study Units and Dimensions",
          "duration_minutes": 90,
          "target_questions": 15,
          "priority": "HIGH",
          "description": "Learn fundamental units, dimensions and dimensional analysis."
        }
      ]
    }
  ]
}`,
    '',
    'RULES:',
    '- Allowed subject: "Physics", "Chemistry", "Mathematics".',
    '- Allowed task_type: "CONCEPT", "LECTURE", "PYQ", "REVISION", "MOCK_TEST", "MOCK_ANALYSIS", "BACKLOG".',
    '- Allowed priority: "HIGH", "MEDIUM", "LOW".',
    '- Allowed phase: "PHASE_A", "PHASE_B", "PHASE_C", "PHASE_D", "PHASE_E".',
    '- Respect daily capacity and use ONLY exact chapter names from the list above.',
  ].join('\n');
}

export function exportCurrentPlanAsJson(data: {
  profile: StudentProfile;
  plannedTasks: PlannedTask[];
  plannedDays: PlannedDayMeta[];
}): string {
  const tasksByDate = new Map<string, PlannedTask[]>();
  for (const t of data.plannedTasks) {
    const list = tasksByDate.get(t.date) ?? [];
    list.push(t);
    tasksByDate.set(t.date, list);
  }

  const dayMetaMap = new Map<string, PlannedDayMeta>(
    data.plannedDays.map((d) => [d.date, d]),
  );

  const allDates = Array.from(tasksByDate.keys()).sort();
  const startDate = allDates[0] ?? data.profile.prepStartDate;
  const endDate = allDates[allDates.length - 1] ?? data.profile.prepEndDate;

  const daily_plans = allDates.map((date, index) => {
    const meta = dayMetaMap.get(date);
    const tasks = (tasksByDate.get(date) ?? []).map((t) => ({
      id: t.id,
      subject: t.subject,
      chapter: t.chapterName,
      task_type: t.taskType,
      title: t.title,
      duration_minutes: t.durationMinutes,
      target_questions: t.targetQuestions,
      priority: t.priority,
      description: t.description,
    }));

    return {
      date,
      day_number: meta?.dayNumber ?? index + 1,
      theme: meta?.theme || 'Planned Study',
      ...(meta?.phase ? { phase: meta.phase } : {}),
      tasks,
    };
  });

  return JSON.stringify(
    {
      schema_version: '1.0',
      plan_id:
        data.plannedTasks[0]?.planId ??
        `jee-main-2027-export-${getTodayIsoDate()}`,
      title: `${data.profile.targetAttempt} Preparation Plan`,
      target_score: data.profile.targetScore,
      start_date: startDate,
      end_date: endDate,
      exam_date: data.profile.examDate ?? null,
      timezone: 'Asia/Kolkata',
      daily_plans,
    },
    null,
    2,
  );
}

export function exportCurrentPlanAsMarkdown(data: {
  profile: StudentProfile;
  plannedTasks: PlannedTask[];
  plannedDays: PlannedDayMeta[];
}): string {
  const tasksByDate = new Map<string, PlannedTask[]>();
  for (const t of data.plannedTasks) {
    const list = tasksByDate.get(t.date) ?? [];
    list.push(t);
    tasksByDate.set(t.date, list);
  }
  const dayMetaMap = new Map<string, PlannedDayMeta>(
    data.plannedDays.map((d) => [d.date, d]),
  );
  const allDates = Array.from(tasksByDate.keys()).sort();

  const lines: string[] = [
    `# JEE COMMAND CENTER 2027 — STUDY PLAN`,
    `- Target: ${data.profile.targetScore}/${data.profile.maxScore} (${data.profile.targetAttempt})`,
    `- Total Planned Tasks: ${data.plannedTasks.length}`,
    '',
  ];

  if (allDates.length === 0) {
    lines.push('No planned tasks currently in the planner.');
    return lines.join('\n');
  }

  for (const date of allDates) {
    const meta = dayMetaMap.get(date);
    const list = tasksByDate.get(date) ?? [];
    lines.push(
      `## ${date}${meta?.theme ? ` — ${meta.theme}` : ''}${meta?.phase ? ` (${meta.phase})` : ''}`,
    );
    for (const t of list) {
      lines.push(
        `- [${t.status}] (${t.taskType}) ${t.subject} — ${t.chapterName}: ${t.title} (${formatDuration(t.durationMinutes)}, ${t.targetQuestions} Qs, ${t.priority})`,
      );
    }
    lines.push('');
  }

  return lines.join('\n');
}
