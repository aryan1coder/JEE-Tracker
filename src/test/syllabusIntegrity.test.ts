import { describe, expect, it } from 'vitest';
import { createDefaultProfile } from '../database/seed';
import { buildInitialChapters, JEE_MAIN_SYLLABUS } from '../database/syllabus';
import { generateChatGptMarkdownReport } from '../services/exportReport';
import { auditAndReconcileChapters } from '../services/syllabusIntegrity';
import type { Chapter } from '../types';

describe('Syllabus data integrity and reconciliation', () => {
  it('has unique canonical IDs and exact official counts (20 Physics, 21 Chemistry, 16 Maths = 57)', () => {
    const ids = new Set(JEE_MAIN_SYLLABUS.map((c) => c.id));
    expect(ids.size).toBe(JEE_MAIN_SYLLABUS.length);
    expect(JEE_MAIN_SYLLABUS.length).toBe(57);
    expect(JEE_MAIN_SYLLABUS.filter((c) => c.subject === 'Physics')).toHaveLength(20);
    expect(JEE_MAIN_SYLLABUS.filter((c) => c.subject === 'Chemistry')).toHaveLength(21);
    expect(JEE_MAIN_SYLLABUS.filter((c) => c.subject === 'Mathematics')).toHaveLength(16);
  });

  it('adds missing canonical chapters while preserving existing progress', () => {
    const partial = buildInitialChapters('2026-12-18T00:00:00.000Z').slice(0, 10);
    partial[0] = {
      ...partial[0],
      status: 'REVISED',
      confidence: 4,
      pyqsAttempted: 30,
      pyqsCorrect: 24,
      notes: 'Keep this progress',
    };

    const { reconciledChapters, report } = auditAndReconcileChapters(partial);
    expect(report.consistent).toBe(true);
    expect(report.missingAdded).toHaveLength(47);
    expect(reconciledChapters).toHaveLength(57);

    const preserved = reconciledChapters.find((c) => c.id === partial[0].id);
    expect(preserved?.status).toBe('REVISED');
    expect(preserved?.pyqsAttempted).toBe(30);
    expect(preserved?.notes).toBe('Keep this progress');
  });

  it('resolves duplicate records and fixes incorrect subject/class categorization without losing progress', () => {
    const base = buildInitialChapters('2026-12-18T00:00:00.000Z');
    const dup: Chapter = {
      ...base[0],
      id: 'legacy-units-dup',
      subject: 'Chemistry', // wrong subject
      classLevel: 'Class 12', // wrong class
      status: 'PRACTICING',
      pyqsAttempted: 25,
      pyqsCorrect: 20,
      notes: 'Legacy note',
    };

    const { reconciledChapters, report } = auditAndReconcileChapters([
      ...base,
      dup,
    ]);
    expect(report.duplicatesResolved).toHaveLength(1);
    expect(report.categorizationFixed).toHaveLength(1);
    expect(reconciledChapters).toHaveLength(57);

    const units = reconciledChapters.find((c) => c.id === 'phy-11-units');
    expect(units?.subject).toBe('Physics');
    expect(units?.classLevel).toBe('Class 11');
    expect(units?.status).toBe('PRACTICING');
    expect(units?.pyqsAttempted).toBe(25);
    expect(units?.notes).toContain('Legacy note');
  });

  it('preserves outside-syllabus chapters and tags them OUTSIDE_SYLLABUS', () => {
    const base = buildInitialChapters('2026-12-18T00:00:00.000Z');
    const legacyChapter: Chapter = {
      id: 'chem-12-polymers-legacy',
      subject: 'Chemistry',
      name: 'Polymers (Legacy)',
      classLevel: 'Class 12',
      priority: 'LOW',
      status: 'REVISED',
      confidence: 3,
      pyqsAttempted: 12,
      pyqsCorrect: 10,
      lastRevisionDate: '2026-12-19',
      notes: 'Preserved legacy chapter',
      updatedAt: '2026-12-19T00:00:00.000Z',
    };

    const { reconciledChapters, report } = auditAndReconcileChapters([
      ...base,
      legacyChapter,
    ]);
    expect(report.outsideSyllabusPreserved).toHaveLength(1);
    expect(reconciledChapters).toHaveLength(58);
    const preserved = reconciledChapters.find(
      (c) => c.id === 'chem-12-polymers-legacy',
    );
    expect(preserved?.syllabusStatus).toBe('OUTSIDE_SYLLABUS');
    expect(preserved?.notes).toBe('Preserved legacy chapter');
  });

  it('ensures ChatGPT export report summary and detailed chapter list match 100%', () => {
    const profile = createDefaultProfile();
    const chapters = buildInitialChapters('2026-12-18T00:00:00.000Z');
    const md = generateChatGptMarkdownReport({
      profile,
      chapters,
      studySessions: [],
      mockTests: [],
    });

    expect(md).toContain('Total Chapters Listed: 57');
    expect(md).toContain('- Physics: 0/20 chapters');
    expect(md).toContain('- Chemistry: 0/21 chapters');
    expect(md).toContain('- Mathematics: 0/16 chapters');
  });
});
