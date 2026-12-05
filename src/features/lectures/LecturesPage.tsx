import {
  ArrowLeft,
  Pencil,
  Play,
  Plus,
  Trash2,
  Video,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { StatCard } from '../../components/ui/StatCard';
import {
  createLectureRecord,
  deleteLectureRecord,
  updateLectureDetailsRecord,
  useChapters,
  useLectures,
  useProfile,
} from '../../hooks/useDatabase';
import {
  aggregateLecturesSummary,
  formatVideoTime,
} from '../../services/lectureProgress';
import { getYouTubeThumbnailUrl } from '../../services/youtube';
import {
  LECTURE_STATUSES,
  SUBJECTS,
  type LectureRecord,
  type LectureStatus,
  type Subject,
} from '../../types';
import { LectureFormModal } from './LectureFormModal';
import { YouTubeLecturePlayer } from './YouTubeLecturePlayer';

function lectureStatusTone(status: LectureStatus) {
  switch (status) {
    case 'COMPLETED':
      return 'green';
    case 'IN_PROGRESS':
      return 'blue';
    case 'UNAVAILABLE':
      return 'rose';
    default:
      return 'neutral';
  }
}

export function LecturesPage() {
  const { lectureId } = useParams<{ lectureId?: string }>();
  const navigate = useNavigate();

  const profile = useProfile();
  const chapters = useChapters();
  const lectures = useLectures();

  const [subjectFilter, setSubjectFilter] = useState<'ALL' | Subject>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LectureStatus>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LectureRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LectureRecord | null>(null);

  const activeLecture = lectureId
    ? lectures.find((l) => l.id === lectureId) ?? null
    : null;

  const summary = useMemo(
    () => aggregateLecturesSummary(lectures),
    [lectures],
  );

  const filtered = useMemo(() => {
    return lectures.filter((l) => {
      if (subjectFilter !== 'ALL' && l.subject !== subjectFilter) return false;
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      return true;
    });
  }, [lectures, subjectFilter, statusFilter]);

  const recentlyWatched = useMemo(() => {
    return lectures
      .filter((l) => l.lastWatchedAt !== null)
      .sort((a, b) =>
        (b.lastWatchedAt ?? '').localeCompare(a.lastWatchedAt ?? ''),
      )
      .slice(0, 4);
  }, [lectures]);

  const chapterSummaries = useMemo(() => {
    const map = new Map<
      string,
      { chapterName: string; subject: Subject; items: LectureRecord[] }
    >();
    for (const l of lectures) {
      const entry = map.get(l.chapterId) ?? {
        chapterName: l.chapterName,
        subject: l.subject,
        items: [],
      };
      entry.items.push(l);
      map.set(l.chapterId, entry);
    }
    return Array.from(map.entries()).map(([chId, val]) => ({
      chapterId: chId,
      chapterName: val.chapterName,
      subject: val.subject,
      summary: aggregateLecturesSummary(val.items),
    }));
  }, [lectures]);

  const threshold = profile.lectureCompletionThreshold ?? 90;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-50">
            YouTube Lecture Tracker
          </h1>
          <p className="text-xs text-slate-400">
            Track chapter-wise PW Manzil &amp; JEE lectures with in-app resume
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Lecture
        </Button>
      </div>

      {/* Active Player View */}
      {activeLecture && (
        <Card className="min-w-0 space-y-3 overflow-hidden border-cyan-400/30">
          <div className="flex items-start justify-between gap-2">
            <div>
              <button
                type="button"
                onClick={() => navigate('/lectures')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All Lectures
              </button>
              <h2 className="mt-1 text-base font-bold text-slate-50">
                {activeLecture.title}
              </h2>
              <p className="text-xs text-slate-400">
                {activeLecture.subject} · {activeLecture.chapterName}
              </p>
            </div>
          </div>

          <YouTubeLecturePlayer
            lecture={activeLecture}
            completionThreshold={threshold}
          />
        </Card>
      )}

      {/* Overall Stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatCard label="Total Lectures" value={summary.totalLectures} />
        <StatCard
          label="Completed"
          value={summary.completedLectures}
          sublabel={`${threshold}% auto or manual`}
        />
        <StatCard label="In Progress" value={summary.inProgressLectures} />
        <StatCard
          label="Overall Watched"
          value={`${summary.overallWatchedPercentage}%`}
          accent={summary.totalLectures > 0}
        />
      </div>

      {/* Filters */}
      <Card padding="sm" className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', ...SUBJECTS] as const).map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSubjectFilter(subj)}
              className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold cursor-pointer ${
                subjectFilter === subj
                  ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['ALL', ...LECTURE_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[32px] rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${
                statusFilter === st
                  ? 'border-blue-400/40 bg-blue-500/20 text-blue-200'
                  : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </Card>

      {/* Lecture List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Video className="h-5 w-5" />}
          title="No lectures added yet"
          description="Add a YouTube lecture URL (e.g., PW Manzil Comeback) and assign it to any Physics, Chemistry, or Mathematics chapter."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add First Lecture
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((lec) => (
            <Card key={lec.id} padding="sm" interactive>
              <div className="flex items-start gap-3">
                <img
                  src={getYouTubeThumbnailUrl(lec.youtubeVideoId)}
                  alt={lec.title}
                  loading="lazy"
                  className="h-16 w-24 shrink-0 rounded-xl border border-white/15 object-cover bg-slate-900"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="blue">{lec.subject}</Badge>
                    <Badge tone={lectureStatusTone(lec.status)}>
                      {lec.status}
                    </Badge>
                    {lec.status === 'COMPLETED' && lec.completionMode && (
                      <Badge tone="neutral">
                        {lec.completionMode === 'AUTO_THRESHOLD'
                          ? 'Auto'
                          : 'Manual'}
                      </Badge>
                    )}
                  </div>
                  <h3 className="mt-1 truncate text-sm font-bold text-slate-100">
                    {lec.title}
                  </h3>
                  <div className="truncate text-xs text-slate-400">
                    {lec.chapterName}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1">
                      <ProgressBar
                        value={lec.watchedPercentage}
                        max={100}
                        tone={lec.status === 'COMPLETED' ? 'green' : 'blue'}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-cyan-300 tabular-nums">
                      {lec.watchedPercentage}%
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
                    Resume: {formatVideoTime(lec.lastPositionSeconds)}
                    {lec.durationSeconds > 0
                      ? ` / ${formatVideoTime(lec.durationSeconds)}`
                      : ''}
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                <Button
                  size="sm"
                  onClick={() => navigate(`/lectures/${lec.id}`)}
                >
                  <Play className="h-3.5 w-3.5" />
                  {lec.lastPositionSeconds > 0 ? 'Resume' : 'Play'}
                </Button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Edit lecture"
                    onClick={() => {
                      setEditing(lec);
                      setModalOpen(true);
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete lecture"
                    onClick={() => setDeleteTarget(lec)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Recently Watched */}
      {recentlyWatched.length > 0 && (
        <Card padding="sm">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Recently Watched
          </h2>
          <ul className="mt-2 divide-y divide-white/10">
            {recentlyWatched.map((lec) => (
              <li
                key={lec.id}
                className="flex items-center justify-between gap-2 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-slate-100">
                    {lec.title}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {lec.chapterName} · {lec.watchedPercentage}%
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(`/lectures/${lec.id}`)}
                >
                  Resume
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Chapter-wise Lecture Progress */}
      {chapterSummaries.length > 0 && (
        <Card padding="sm">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Chapter-wise Lecture Progress
          </h2>
          <div className="mt-2 space-y-2.5">
            {chapterSummaries.map((cs) => (
              <div key={cs.chapterId} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-semibold text-slate-200">
                    {cs.subject}: {cs.chapterName}
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold text-slate-300 tabular-nums">
                    {cs.summary.completedLectures}/{cs.summary.totalLectures}{' '}
                    done ({cs.summary.overallWatchedPercentage}%)
                  </span>
                </div>
                <ProgressBar
                  value={cs.summary.overallWatchedPercentage}
                  max={100}
                  tone={
                    cs.summary.completedLectures === cs.summary.totalLectures
                      ? 'green'
                      : 'blue'
                  }
                />
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Edit Lecture' : 'Add YouTube Lecture'}
      >
        <LectureFormModal
          chapters={chapters}
          initial={editing}
          onCancel={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          onSave={async (data) => {
            if (editing) {
              await updateLectureDetailsRecord(editing.id, {
                title: data.title,
                youtubeUrl: data.youtubeUrl,
              });
            } else {
              await createLectureRecord(data);
            }
            setModalOpen(false);
            setEditing(null);
          }}
        />
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete Lecture?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.title}" and its saved watch progress?`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteLectureRecord(deleteTarget.id);
            if (activeLecture?.id === deleteTarget.id) {
              navigate('/lectures');
            }
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
