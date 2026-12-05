import { AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ProgressBar } from '../../components/ui/ProgressBar';
import {
  markLectureUnavailableRecord,
  saveLecturePlaybackProgress,
  toggleLectureManualComplete,
} from '../../hooks/useDatabase';
import { formatVideoTime } from '../../services/lectureProgress';
import type { LectureRecord } from '../../types';

interface YTPlayerInstance {
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: {
          data: number;
          target: YTPlayerInstance;
        }) => void;
        onError?: (event: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevCallback) prevCallback();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube IFrame API failed to initialize.'));
      }
    };

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        reject(
          new Error(
            'Could not load YouTube IFrame API. Check your internet connection.',
          ),
        );
      };
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

function mapYouTubeError(code: number): {
  message: string;
  unavailable: boolean;
} {
  switch (code) {
    case 2:
      return {
        message: 'Invalid YouTube video ID or URL parameter.',
        unavailable: false,
      };
    case 5:
      return {
        message: 'HTML5 player error occurred while loading this video.',
        unavailable: false,
      };
    case 100:
      return {
        message:
          'This video is unavailable, private, or has been deleted on YouTube.',
        unavailable: true,
      };
    case 101:
    case 150:
      return {
        message:
          'Embedding is disabled by the video owner. You can still open it directly on YouTube, but in-app playback is blocked.',
        unavailable: true,
      };
    default:
      return {
        message: `YouTube player reported an error (code ${code}).`,
        unavailable: false,
      };
  }
}

interface YouTubeLecturePlayerProps {
  lecture: LectureRecord;
  completionThreshold: number;
}

export function YouTubeLecturePlayer({
  lecture,
  completionThreshold,
}: YouTubeLecturePlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const readyRef = useRef(false);
  const stateRef = useRef<number>(-1);
  const thresholdRef = useRef(completionThreshold);
  thresholdRef.current = completionThreshold;

  const [loading, setLoading] = useState(true);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [statusLabel, setStatusLabel] = useState('Ready to play');

  const persistSnapshot = async (
    target: YTPlayerInstance,
    forceIfPausedOrEnded = false,
  ) => {
    if (!readyRef.current) return;
    const state = stateRef.current;
    // Never save progress while buffering (3) or unstarted (-1)
    if (state === 3 || state === -1) return;
    if (!forceIfPausedOrEnded && state !== 1) return;

    const currentTime = target.getCurrentTime?.() ?? 0;
    const duration = target.getDuration?.() ?? 0;
    await saveLecturePlaybackProgress(
      lecture.id,
      currentTime,
      duration,
      false,
      thresholdRef.current,
    );
  };

  useEffect(() => {
    let active = true;
    readyRef.current = false;
    stateRef.current = -1;
    setLoading(true);
    setPlayerError(null);
    setStatusLabel('Loading player...');

    loadYouTubeIframeApi()
      .then((YT) => {
        if (!active || !containerRef.current) return;
        containerRef.current.innerHTML = '';
        const mountEl = document.createElement('div');
        containerRef.current.appendChild(mountEl);

        playerRef.current = new YT.Player(mountEl, {
          videoId: lecture.youtubeVideoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 0,
            start: Math.floor(lecture.lastPositionSeconds),
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
          },
          events: {
            onReady: () => {
              if (!active) return;
              readyRef.current = true;
              setLoading(false);
              setStatusLabel(
                lecture.lastPositionSeconds > 0
                  ? `Ready to resume at ${formatVideoTime(lecture.lastPositionSeconds)}`
                  : 'Ready to play',
              );
            },
            onStateChange: (event) => {
              if (!active) return;
              stateRef.current = event.data;
              if (event.data === 1) {
                setStatusLabel('Playing · tracking progress');
              } else if (event.data === 2) {
                setStatusLabel('Paused · position saved');
                void persistSnapshot(event.target, true);
              } else if (event.data === 0) {
                setStatusLabel('Ended · progress saved');
                void persistSnapshot(event.target, true);
              } else if (event.data === 3) {
                setStatusLabel('Buffering...');
              }
            },
            onError: (event) => {
              if (!active) return;
              readyRef.current = false;
              setLoading(false);
              const mapped = mapYouTubeError(event.data);
              setPlayerError(mapped.message);
              setStatusLabel('Unavailable');
              if (mapped.unavailable) {
                void markLectureUnavailableRecord(lecture.id);
              }
            },
          },
        });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoading(false);
        setPlayerError(
          err instanceof Error
            ? err.message
            : 'Unable to load YouTube player.',
        );
      });

    const interval = window.setInterval(() => {
      if (playerRef.current && readyRef.current && stateRef.current === 1) {
        void persistSnapshot(playerRef.current, false);
      }
    }, 5000);

    return () => {
      active = false;
      window.clearInterval(interval);
      if (playerRef.current && readyRef.current) {
        void persistSnapshot(playerRef.current, true);
      }
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore destroy errors
      }
      playerRef.current = null;
    };
    // Re-initialize only when lecture id or videoId changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lecture.id, lecture.youtubeVideoId]);

  return (
    <div className="space-y-3">
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 ${
          playerError ? 'min-h-[196px] py-5 px-4' : 'aspect-video'
        }`}
      >
        {loading && !playerError && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-900/80 text-xs font-medium text-white">
            Loading official YouTube player...
          </div>
        )}
        {playerError ? (
          <div className="flex flex-col items-center justify-center text-center text-white">
            <AlertTriangle className="h-7 w-7 text-amber-400" />
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-200">
              {playerError}
            </p>
            <a
              href={lecture.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/25"
            >
              Open on YouTube
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : (
          <div ref={containerRef} className="h-full w-full" />
        )}
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              tone={
                lecture.status === 'COMPLETED'
                  ? 'green'
                  : lecture.status === 'UNAVAILABLE'
                    ? 'rose'
                    : lecture.status === 'IN_PROGRESS'
                      ? 'blue'
                      : 'neutral'
              }
            >
              {lecture.status}
            </Badge>
            {lecture.status === 'COMPLETED' && lecture.completionMode && (
              <Badge tone="neutral">
                {lecture.completionMode === 'AUTO_THRESHOLD'
                  ? `Auto (${completionThreshold}%)`
                  : 'Manual'}
              </Badge>
            )}
            <span className="text-[11px] font-medium text-slate-500">
              {statusLabel}
            </span>
          </div>
          <span className="text-xs font-bold text-slate-900 tabular-nums">
            {lecture.watchedPercentage}% watched
          </span>
        </div>

        <ProgressBar
          value={lecture.watchedPercentage}
          max={100}
          label="Lecture watch progress"
          tone={lecture.status === 'COMPLETED' ? 'green' : 'blue'}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 tabular-nums">
          <span>
            Last position: {formatVideoTime(lecture.lastPositionSeconds)}
            {lecture.durationSeconds > 0
              ? ` / ${formatVideoTime(lecture.durationSeconds)}`
              : ''}
          </span>
          <Button
            size="sm"
            variant={lecture.status === 'COMPLETED' ? 'secondary' : 'primary'}
            onClick={() => void toggleLectureManualComplete(lecture.id)}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {lecture.status === 'COMPLETED'
              ? 'Unmark Completed'
              : 'Mark Completed'}
          </Button>
        </div>

        <p className="text-[10px] text-slate-400">
          Progress is measured from playback inside this player (external
          YouTube app history is not accessible).
        </p>
      </div>
    </div>
  );
}
