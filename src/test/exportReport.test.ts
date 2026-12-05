import { describe, expect, it } from 'vitest';
import { createDefaultProfile } from '../database/seed';
import { buildInitialChapters } from '../database/syllabus';
import {
  CHATGPT_ANALYSIS_PROMPT,
  generateChatGptJsonReport,
  generateChatGptMarkdownReport,
  generateMockTestsCsv,
  generateStudySessionsCsv,
} from '../services/exportReport';
import type { MockTest, StudySession } from '../types';

describe('ChatGPT export report generation', () => {
  const profile = createDefaultProfile('2026-12-18T00:00:00.000Z');
  const chapters = buildInitialChapters('2026-12-18T00:00:00.000Z');
  const studySessions: StudySession[] = [
    {
      id: 's1',
      date: '2026-12-19',
      subject: 'Chemistry',
      chapterId: 'chem-12-coordination',
      chapterName: 'Coordination Compounds',
      lecturesCompleted: 1,
      pyqsAttempted: 20,
      pyqsCorrect: 15,
      pyqsIncorrect: 5,
      revisionSessions: 1,
      durationMinutes: 90,
      notes: 'CFT splitting',
      completed: true,
      createdAt: '2026-12-19T10:00:00.000Z',
      updatedAt: '2026-12-19T10:00:00.000Z',
    },
  ];
  const mockTests: MockTest[] = [
    {
      id: 'm1',
      name: 'Mock Test 1',
      date: '2026-12-20',
      physicsMarks: 20,
      chemistryMarks: 24,
      mathematicsMarks: 12,
      totalMarks: 56,
      correctAnswers: 16,
      incorrectAnswers: 8,
      unattemptedQuestions: 51,
      timeSpentMinutes: 180,
      source: 'NTA',
      notes: 'Lost marks in sign errors',
      mistakeCategories: ['Calculation error'],
      markingScheme: { correctMarks: 4, incorrectMarks: -1, unattemptedMarks: 0 },
      createdAt: '2026-12-20T12:00:00.000Z',
      updatedAt: '2026-12-20T12:00:00.000Z',
    },
  ];

  it('includes the exact ChatGPT instruction and all 13 sections in Markdown', () => {
    const md = generateChatGptMarkdownReport({
      profile,
      chapters,
      studySessions,
      mockTests,
    });

    expect(md).toContain(CHATGPT_ANALYSIS_PROMPT);
    expect(md).toContain('## 1. Student Profile');
    expect(md).toContain('## 2. Preparation Period');
    expect(md).toContain('## 3. Target Score');
    expect(md).toContain('## 4. Daily Study History');
    expect(md).toContain('## 5. Subject-wise Progress');
    expect(md).toContain('## 6. Chapter-wise Statuses');
    expect(md).toContain('## 7. PYQ Performance');
    expect(md).toContain('## 8. Mock Test History');
    expect(md).toContain('## 9. Accuracy');
    expect(md).toContain('## 10. Repeated Mistakes');
    expect(md).toContain('## 11. Weak Chapters');
    expect(md).toContain('## 12. Recent Improvements');
    expect(md).toContain('## 13. Pending Targets');
  });

  it('generates valid JSON and CSV exports', () => {
    const jsonStr = generateChatGptJsonReport({
      profile,
      chapters,
      studySessions,
      mockTests,
    });
    const parsed = JSON.parse(jsonStr);
    expect(parsed.instruction).toBe(CHATGPT_ANALYSIS_PROMPT);
    expect(parsed.mockTestHistory).toHaveLength(1);

    const studyCsv = generateStudySessionsCsv(studySessions);
    expect(studyCsv).toContain('Coordination Compounds');

    const mockCsv = generateMockTestsCsv(mockTests);
    expect(mockCsv).toContain('Mock Test 1');
  });
});
