import { describe, expect, it } from 'vitest';
import {
  applyStudySessionToChapter,
  transitionChapterStatus,
} from '../services/chapterRules';
import type { Chapter } from '../types';

function makeChapter(overrides: Partial<Chapter> = {}): Chapter {
  return {
    id: 'phy-12-current-electricity',
    subject: 'Physics',
    name: 'Current Electricity',
    classLevel: 'Class 12',
    priority: 'HIGH',
    status: 'NOT STARTED',
    confidence: 1,
    pyqsAttempted: 0,
    pyqsCorrect: 0,
    lastRevisionDate: null,
    notes: '',
    updatedAt: '2026-12-18T00:00:00.000Z',
    ...overrides,
  };
}

describe('Chapter status transitions', () => {
  it('never automatically marks a chapter MASTERED when marked REVISED', () => {
    const ch = makeChapter({ status: 'PRACTICING' });
    const revised = transitionChapterStatus(ch, 'REVISED', '2026-12-20');
    expect(revised.status).toBe('REVISED');
    expect(revised.status).not.toBe('MASTERED');
    expect(revised.lastRevisionDate).toBe('2026-12-20');
  });

  it('allows explicit transition to MASTERED when chosen by user', () => {
    const ch = makeChapter({ status: 'REVISED' });
    const mastered = transitionChapterStatus(ch, 'MASTERED', '2026-12-22');
    expect(mastered.status).toBe('MASTERED');
    expect(mastered.lastRevisionDate).toBe('2026-12-22');
  });

  it('updates PYQs and moves NOT STARTED to PRACTICING on completed session, without marking MASTERED', () => {
    const ch = makeChapter();
    const updated = applyStudySessionToChapter(ch, {
      pyqsAttempted: 20,
      pyqsCorrect: 14,
      revisionSessions: 1,
      date: '2026-12-19',
      completed: true,
    });
    expect(updated.status).toBe('PRACTICING');
    expect(updated.pyqsAttempted).toBe(20);
    expect(updated.pyqsCorrect).toBe(14);
    expect(updated.lastRevisionDate).toBe('2026-12-19');
  });
});
