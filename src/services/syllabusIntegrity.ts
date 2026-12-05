import { JEE_MAIN_SYLLABUS, type SyllabusSeedItem } from '../database/syllabus';
import { SUBJECTS, type Chapter, type Subject } from '../types';

export interface SubjectIntegrityCount {
  subject: Subject;
  canonicalCount: number;
  officialInDbCount: number;
  outsideSyllabusCount: number;
}

export interface DataIntegrityReport {
  auditedAt: string;
  canonicalTotal: number;
  databaseTotal: number;
  missingAdded: string[];
  duplicatesResolved: string[];
  categorizationFixed: string[];
  outsideSyllabusPreserved: string[];
  subjectBreakdown: SubjectIntegrityCount[];
  consistent: boolean;
}

const STATUS_RANK: Record<Chapter['status'], number> = {
  'NOT STARTED': 0,
  LEARNING: 1,
  PRACTICING: 2,
  REVISED: 3,
  MASTERED: 4,
};

function mergeChapterProgress(primary: Chapter, secondary: Chapter): Chapter {
  const pickStatus =
    STATUS_RANK[secondary.status] > STATUS_RANK[primary.status]
      ? secondary.status
      : primary.status;

  const pyqsAttempted = Math.max(primary.pyqsAttempted, secondary.pyqsAttempted);
  const pyqsCorrect = Math.min(
    pyqsAttempted,
    Math.max(primary.pyqsCorrect, secondary.pyqsCorrect),
  );

  const notes = [primary.notes, secondary.notes]
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .join(' | ');

  const lastRevisionDate =
    primary.lastRevisionDate && secondary.lastRevisionDate
      ? primary.lastRevisionDate > secondary.lastRevisionDate
        ? primary.lastRevisionDate
        : secondary.lastRevisionDate
      : (primary.lastRevisionDate ?? secondary.lastRevisionDate);

  const lastStudiedDate =
    primary.lastStudiedDate && secondary.lastStudiedDate
      ? primary.lastStudiedDate > secondary.lastStudiedDate
        ? primary.lastStudiedDate
        : secondary.lastStudiedDate
      : (primary.lastStudiedDate ?? secondary.lastStudiedDate ?? null);

  return {
    ...primary,
    status: pickStatus,
    confidence: Math.max(primary.confidence, secondary.confidence),
    pyqsAttempted,
    pyqsCorrect,
    lastRevisionDate,
    lastStudiedDate,
    notes,
    manualPriorityOverride:
      primary.manualPriorityOverride ?? secondary.manualPriorityOverride ?? null,
    updatedAt: new Date().toISOString(),
  };
}

function buildFromCanonical(item: SyllabusSeedItem, nowIso: string): Chapter {
  return {
    id: item.id,
    subject: item.subject,
    name: item.name,
    classLevel: item.classLevel,
    priority: item.priority,
    manualPriorityOverride: null,
    syllabusStatus: 'OFFICIAL',
    prerequisites: [...item.prerequisites],
    userDifficulty: item.defaultDifficulty,
    lastStudiedDate: null,
    status: 'NOT STARTED',
    confidence: 1,
    pyqsAttempted: 0,
    pyqsCorrect: 0,
    lastRevisionDate: null,
    notes: '',
    updatedAt: nowIso,
  };
}

export function auditAndReconcileChapters(
  existingChapters: Chapter[],
  canonicalList: readonly SyllabusSeedItem[] = JEE_MAIN_SYLLABUS,
): {
  reconciledChapters: Chapter[];
  report: DataIntegrityReport;
  changed: boolean;
} {
  const nowIso = new Date().toISOString();
  const canonicalById = new Map(canonicalList.map((c) => [c.id, c]));
  const canonicalByName = new Map(
    canonicalList.map((c) => [c.name.trim().toLowerCase(), c]),
  );

  const missingAdded: string[] = [];
  const duplicatesResolved: string[] = [];
  const categorizationFixed: string[] = [];
  const outsideSyllabusPreserved: string[] = [];

  let changed = false;

  // Step 1: Group existing records by canonical ID (if matched) or existing ID
  const byResolvedId = new Map<string, Chapter>();

  for (const raw of existingChapters) {
    const canonById = canonicalById.get(raw.id);
    const canonByName = canonicalByName.get(raw.name.trim().toLowerCase());
    const canon = canonById ?? canonByName ?? null;

    if (canon) {
      let normalized: Chapter = {
        ...raw,
        id: canon.id,
        name: canon.name,
        syllabusStatus: 'OFFICIAL',
        prerequisites: [...canon.prerequisites],
        userDifficulty: raw.userDifficulty ?? canon.defaultDifficulty,
        manualPriorityOverride: raw.manualPriorityOverride ?? null,
        lastStudiedDate: raw.lastStudiedDate ?? null,
      };

      if (
        raw.subject !== canon.subject ||
        raw.classLevel !== canon.classLevel ||
        raw.id !== canon.id
      ) {
        normalized = {
          ...normalized,
          subject: canon.subject,
          classLevel: canon.classLevel,
          updatedAt: nowIso,
        };
        categorizationFixed.push(`${raw.name} (${raw.id} -> ${canon.id})`);
        changed = true;
      }

      if (
        raw.syllabusStatus !== 'OFFICIAL' ||
        !raw.prerequisites ||
        !raw.userDifficulty
      ) {
        changed = true;
      }

      const prev = byResolvedId.get(canon.id);
      if (prev) {
        byResolvedId.set(canon.id, mergeChapterProgress(prev, normalized));
        duplicatesResolved.push(`${canon.name} (${canon.id})`);
        changed = true;
      } else {
        byResolvedId.set(canon.id, normalized);
      }
    } else {
      // Outside current official syllabus: preserve record without deleting!
      const preserved: Chapter = {
        ...raw,
        syllabusStatus: 'OUTSIDE_SYLLABUS',
        prerequisites: raw.prerequisites ?? [],
        userDifficulty: raw.userDifficulty ?? 'MODERATE',
        manualPriorityOverride: raw.manualPriorityOverride ?? null,
        lastStudiedDate: raw.lastStudiedDate ?? null,
      };
      if (raw.syllabusStatus !== 'OUTSIDE_SYLLABUS') {
        changed = true;
      }

      const prev = byResolvedId.get(preserved.id);
      if (prev) {
        byResolvedId.set(preserved.id, mergeChapterProgress(prev, preserved));
        duplicatesResolved.push(`${preserved.name} (${preserved.id})`);
        changed = true;
      } else {
        byResolvedId.set(preserved.id, preserved);
        outsideSyllabusPreserved.push(`${preserved.name} (${preserved.id})`);
      }
    }
  }

  // Step 2: Ensure all canonical chapters exist
  for (const canon of canonicalList) {
    if (!byResolvedId.has(canon.id)) {
      byResolvedId.set(canon.id, buildFromCanonical(canon, nowIso));
      missingAdded.push(`${canon.name} (${canon.id})`);
      changed = true;
    }
  }

  const reconciledChapters = Array.from(byResolvedId.values());

  const subjectBreakdown: SubjectIntegrityCount[] = SUBJECTS.map((subject) => {
    const canonicalCount = canonicalList.filter(
      (c) => c.subject === subject,
    ).length;
    const officialInDbCount = reconciledChapters.filter(
      (c) => c.subject === subject && c.syllabusStatus === 'OFFICIAL',
    ).length;
    const outsideSyllabusCount = reconciledChapters.filter(
      (c) => c.subject === subject && c.syllabusStatus === 'OUTSIDE_SYLLABUS',
    ).length;

    return {
      subject,
      canonicalCount,
      officialInDbCount,
      outsideSyllabusCount,
    };
  });

  const consistent = subjectBreakdown.every(
    (s) => s.canonicalCount === s.officialInDbCount,
  );

  return {
    reconciledChapters,
    changed,
    report: {
      auditedAt: nowIso,
      canonicalTotal: canonicalList.length,
      databaseTotal: reconciledChapters.length,
      missingAdded,
      duplicatesResolved,
      categorizationFixed,
      outsideSyllabusPreserved,
      subjectBreakdown,
      consistent,
    },
  };
}
