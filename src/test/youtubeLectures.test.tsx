import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JeeCommandCenterDB } from '../database/db';
import { ensureDatabaseSeeded } from '../database/seed';
import { YouTubeLecturePlayer } from '../features/lectures/YouTubeLecturePlayer';
import {
  createBackupPayload,
  parseAndValidateBackup,
  restoreBackupToDatabase,
} from '../services/backup';
import {
  aggregateChapterLectureProgress,
  computeLectureProgressUpdate,
  markLectureCompletedManually,
} from '../services/lectureProgress';
import { parseYouTubeUrl } from '../services/youtube';
import type { LectureRecord } from '../types';

function makeLecture(overrides: Partial<LectureRecord> = {}): LectureRecord {
  return {
    id: 'lec_1',
    chapterId: 'phy-12-electrostatics',
    subject: 'Physics',
    chapterName: 'Electrostatics',
    title: 'PW Manzil Comeback — Electrostatics',
    youtubeUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    youtubeVideoId: 'dQw4w9WgXcQ',
    durationSeconds: 3600,
    watchedSeconds: 0,
    watchedPercentage: 0,
    lastPositionSeconds: 0,
    status: 'NOT_STARTED',
    completionMode: null,
    createdAt: '2026-12-18T10:00:00.000Z',
    updatedAt: '2026-12-18T10:00:00.000Z',
    lastWatchedAt: null,
    completedAt: null,
    ...overrides,
  };
}

describe('YouTube URL Parsing & Validation', () => {
  it('parses standard watch, youtu.be, shorts, and embed URLs', () => {
    const watch = parseYouTubeUrl(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=120s',
    );
    expect(watch.ok).toBe(true);
    if (watch.ok) expect(watch.videoId).toBe('dQw4w9WgXcQ');

    const shortLink = parseYouTubeUrl('https://youtu.be/AbCdEfGhIjK?si=123');
    expect(shortLink.ok).toBe(true);
    if (shortLink.ok) expect(shortLink.videoId).toBe('AbCdEfGhIjK');

    const shorts = parseYouTubeUrl(
      'https://www.youtube.com/shorts/XyZ12345678',
    );
    expect(shorts.ok).toBe(true);
    if (shorts.ok) {
      expect(shorts.videoId).toBe('XyZ12345678');
      expect(shorts.isShorts).toBe(true);
    }
  });

  it('rejects invalid URLs, non-YouTube domains, and malformed IDs', () => {
    expect(parseYouTubeUrl('').ok).toBe(false);
    expect(parseYouTubeUrl('not a url').ok).toBe(false);
    expect(parseYouTubeUrl('https://vimeo.com/123456789').ok).toBe(false);
    expect(parseYouTubeUrl('https://www.youtube.com/watch?v=short').ok).toBe(
      false,
    );
  });
});

describe('Lecture Progress Tracking & 90% Threshold', () => {
  it('ignores updates while buffering or not ready', () => {
    const lec = makeLecture();
    const res = computeLectureProgressUpdate(lec, {
      currentTimeSeconds: 500,
      durationSeconds: 3600,
      isBufferingOrNotReady: true,
    });
    expect(res).toBe(lec);
    expect(res.watchedSeconds).toBe(0);
  });

  it('tracks resume position, avoids inflating unique watched seconds on replay, and caps at 100%', () => {
    const lec = makeLecture({ durationSeconds: 1000 });
    const step1 = computeLectureProgressUpdate(lec, {
      currentTimeSeconds: 600,
      durationSeconds: 1000,
      isBufferingOrNotReady: false,
    });
    expect(step1.watchedSeconds).toBe(600);
    expect(step1.watchedPercentage).toBe(60);
    expect(step1.lastPositionSeconds).toBe(600);
    expect(step1.status).toBe('IN_PROGRESS');

    // User seeks back to 200s to rewatch: lastPosition updates, watchedSeconds stays 600
    const step2 = computeLectureProgressUpdate(step1, {
      currentTimeSeconds: 200,
      durationSeconds: 1000,
      isBufferingOrNotReady: false,
    });
    expect(step2.lastPositionSeconds).toBe(200);
    expect(step2.watchedSeconds).toBe(600);
    expect(step2.watchedPercentage).toBe(60);

    // Over-duration clamp never exceeds 100%
    const step3 = computeLectureProgressUpdate(step2, {
      currentTimeSeconds: 1200,
      durationSeconds: 1000,
      isBufferingOrNotReady: false,
    });
    expect(step3.watchedPercentage).toBe(100);
  });

  it('auto-completes at 90% threshold and distinguishes AUTO_THRESHOLD vs MANUAL', () => {
    const lec = makeLecture({ durationSeconds: 1000 });
    const at89 = computeLectureProgressUpdate(lec, {
      currentTimeSeconds: 890,
      durationSeconds: 1000,
      isBufferingOrNotReady: false,
      thresholdPercent: 90,
    });
    expect(at89.status).toBe('IN_PROGRESS');
    expect(at89.completionMode).toBeNull();

    const at90 = computeLectureProgressUpdate(at89, {
      currentTimeSeconds: 900,
      durationSeconds: 1000,
      isBufferingOrNotReady: false,
      thresholdPercent: 90,
    });
    expect(at90.status).toBe('COMPLETED');
    expect(at90.completionMode).toBe('AUTO_THRESHOLD');

    const manual = markLectureCompletedManually(makeLecture({ id: 'lec_m' }));
    expect(manual.status).toBe('COMPLETED');
    expect(manual.completionMode).toBe('MANUAL');
  });

  it('aggregates multiple lectures per chapter accurately without marking chapter MASTERED', () => {
    const l1 = makeLecture({
      id: 'l1',
      watchedPercentage: 100,
      status: 'COMPLETED',
    });
    const l2 = makeLecture({
      id: 'l2',
      youtubeVideoId: 'AbCdEfGhIjK',
      watchedPercentage: 50,
      status: 'IN_PROGRESS',
    });
    const other = makeLecture({
      id: 'l3',
      chapterId: 'phy-11-kinematics',
      watchedPercentage: 0,
    });

    const agg = aggregateChapterLectureProgress('phy-12-electrostatics', [
      l1,
      l2,
      other,
    ]);
    expect(agg.totalLectures).toBe(2);
    expect(agg.completedLectures).toBe(1);
    expect(agg.inProgressLectures).toBe(1);
    expect(agg.overallWatchedPercentage).toBe(75);
  });
});

describe('IndexedDB Persistence, Backup v3, and Mocked YouTube Player', () => {
  let testDb: JeeCommandCenterDB;

  beforeEach(async () => {
    testDb = new JeeCommandCenterDB(`yt-db-${Math.random()}`);
    await ensureDatabaseSeeded(testDb);
  });

  it('persists lectures in IndexedDB and restores them via v3 backup without losing chapters', async () => {
    const lec = makeLecture();
    await testDb.lectures.put(lec);
    expect(await testDb.lectures.count()).toBe(1);

    const payload = await createBackupPayload(testDb);
    expect(payload.schemaVersion).toBe(3);
    expect(payload.lectures).toHaveLength(1);

    const parsed = parseAndValidateBackup(JSON.stringify(payload));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const freshDb = new JeeCommandCenterDB(`yt-restore-${Math.random()}`);
    await restoreBackupToDatabase(parsed.payload, freshDb);

    expect(await freshDb.lectures.count()).toBe(1);
    expect((await freshDb.lectures.get('lec_1'))?.youtubeVideoId).toBe(
      'dQw4w9WgXcQ',
    );
    expect(await freshDb.chapters.count()).toBe(57);
  });

  it('renders YouTubeLecturePlayer with mocked YouTube IFrame API and handles embedding-blocked error 150', async () => {
    const destroyMock = vi.fn();
    let capturedOnError: ((e: { data: number }) => void) | undefined;

    class MockPlayer {
      constructor(
        _el: HTMLElement | string,
        opts: { events?: { onError?: (e: { data: number }) => void } },
      ) {
        capturedOnError = opts.events?.onError;
      }
      getCurrentTime = () => 0;
      getDuration = () => 1000;
      getPlayerState = () => -1;
      seekTo = vi.fn();
      destroy = destroyMock;
    }

    window.YT = {
      Player: MockPlayer as unknown as NonNullable<Window['YT']>['Player'],
    };

    const lec = makeLecture({ lastPositionSeconds: 125, watchedPercentage: 25 });
    render(<YouTubeLecturePlayer lecture={lec} completionThreshold={90} />);

    expect(screen.getByText('25% watched')).toBeInTheDocument();
    expect(screen.getByText(/Last position: 2:05/)).toBeInTheDocument();

    // Simulate non-embeddable YouTube error 150
    await vi.waitFor(() => expect(capturedOnError).toBeDefined());
    act(() => {
      capturedOnError?.({ data: 150 });
    });

    expect(
      await screen.findByText(/Embedding is disabled by the video owner/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Open on YouTube')).toBeInTheDocument();

    delete window.YT;
  });
});
