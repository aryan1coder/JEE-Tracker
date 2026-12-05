import { describe, expect, it } from 'vitest';
import { buildInitialChapters } from '../database/syllabus';
import { evaluateChapterPriority } from '../services/priorityEngine';

describe('Intelligent Priority Engine', () => {
  it('assigns CRITICAL to foundation chapters blocking multiple downstream chapters', () => {
    const chapters = buildInitialChapters('2026-12-18T00:00:00.000Z');
    const goc = chapters.find((c) => c.id === 'chem-11-goc')!;
    const evalRes = evaluateChapterPriority(goc, chapters, '2026-12-20');
    expect(evalRes.derivedPriority).toBe('CRITICAL');
    expect(evalRes.effectivePriority).toBe('CRITICAL');
    expect(evalRes.reasons.length).toBeGreaterThan(0);
  });

  it('assigns LOW to MASTERED chapters and respects manual overrides', () => {
    const chapters = buildInitialChapters('2026-12-18T00:00:00.000Z');
    const target = {
      ...chapters[0],
      status: 'MASTERED' as const,
      confidence: 5,
    };
    const autoEval = evaluateChapterPriority(target, chapters, '2026-12-20');
    expect(autoEval.derivedPriority).toBe('LOW');
    expect(autoEval.isOverridden).toBe(false);

    const overridden = { ...target, manualPriorityOverride: 'HIGH' as const };
    const manualEval = evaluateChapterPriority(
      overridden,
      chapters,
      '2026-12-20',
    );
    expect(manualEval.derivedPriority).toBe('LOW');
    expect(manualEval.effectivePriority).toBe('HIGH');
    expect(manualEval.isOverridden).toBe(true);
  });

  it('detects unfinished prerequisites and low PYQ accuracy', () => {
    const chapters = buildInitialChapters('2026-12-18T00:00:00.000Z');
    const rotational = chapters.find(
      (c) => c.id === 'phy-11-rotational-motion',
    )!;
    const lowAccRotational = {
      ...rotational,
      status: 'PRACTICING' as const,
      pyqsAttempted: 20,
      pyqsCorrect: 6, // 30%
    };

    const evalRes = evaluateChapterPriority(
      lowAccRotational,
      chapters,
      '2026-12-20',
    );
    expect(evalRes.derivedPriority).toBe('CRITICAL');
    expect(evalRes.unfinishedPrerequisites.length).toBeGreaterThan(0);
    expect(evalRes.pyqAccuracy).toBe(30);
  });
});
