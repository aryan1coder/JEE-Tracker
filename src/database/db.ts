import Dexie, { type Table } from 'dexie';
import type {
  Chapter,
  LectureRecord,
  MockTest,
  PlannedDayMeta,
  PlannedTask,
  StudentProfile,
  StudySession,
} from '../types';

export class JeeCommandCenterDB extends Dexie {
  profile!: Table<StudentProfile, string>;
  chapters!: Table<Chapter, string>;
  studySessions!: Table<StudySession, string>;
  mockTests!: Table<MockTest, string>;
  plannedTasks!: Table<PlannedTask, string>;
  plannedDays!: Table<PlannedDayMeta, string>;
  lectures!: Table<LectureRecord, string>;

  constructor(dbName = 'jee-command-center-2027') {
    super(dbName);
    this.version(1).stores({
      profile: 'id',
      chapters: 'id, subject, classLevel, status, priority',
      studySessions: 'id, date, subject, chapterId, completed',
      mockTests: 'id, date, totalMarks',
    });

    this.version(2)
      .stores({
        profile: 'id',
        chapters: 'id, subject, classLevel, status, priority',
        studySessions: 'id, date, subject, chapterId, completed',
        mockTests: 'id, date, totalMarks',
        plannedTasks:
          'id, date, subject, chapterId, status, priority, taskType, planId',
        plannedDays: 'date, planId, phase',
      })
      .upgrade(async (tx) => {
        await tx
          .table('profile')
          .toCollection()
          .modify((p: StudentProfile) => {
            if (p.examDate === undefined) p.examDate = null;
            if (p.dailyCapacityMinutes === undefined) {
              p.dailyCapacityMinutes = 360;
            }
          });
      });

    this.version(3)
      .stores({
        profile: 'id',
        chapters: 'id, subject, classLevel, status, priority, syllabusStatus',
        studySessions: 'id, date, subject, chapterId, completed',
        mockTests: 'id, date, totalMarks',
        plannedTasks:
          'id, date, subject, chapterId, status, priority, taskType, planId',
        plannedDays: 'date, planId, phase',
      })
      .upgrade(async (tx) => {
        await tx
          .table('profile')
          .toCollection()
          .modify((p: StudentProfile) => {
            if (p.lastBackupAt === undefined) p.lastBackupAt = null;
          });
      });

    this.version(4)
      .stores({
        profile: 'id',
        chapters: 'id, subject, classLevel, status, priority, syllabusStatus',
        studySessions: 'id, date, subject, chapterId, completed',
        mockTests: 'id, date, totalMarks',
        plannedTasks:
          'id, date, subject, chapterId, status, priority, taskType, planId',
        plannedDays: 'date, planId, phase',
        lectures: 'id, chapterId, subject, youtubeVideoId, status, lastWatchedAt',
      })
      .upgrade(async (tx) => {
        await tx
          .table('profile')
          .toCollection()
          .modify((p: StudentProfile) => {
            if (p.lectureCompletionThreshold === undefined) {
              p.lectureCompletionThreshold = 90;
            }
          });
      });
  }
}

export const db = new JeeCommandCenterDB();
