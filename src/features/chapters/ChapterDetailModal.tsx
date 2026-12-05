import { Pencil, Play, Plus, Trash2, Video } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Select } from '../../components/ui/Select';
import {
  createLectureRecord,
  deleteLectureRecord,
  updateLectureDetailsRecord,
  useLectures,
} from '../../hooks/useDatabase';
import { chapterSchema } from '../../schemas';
import { transitionChapterStatus } from '../../services/chapterRules';
import {
  aggregateChapterLectureProgress,
  formatVideoTime,
} from '../../services/lectureProgress';
import { evaluateChapterPriority } from '../../services/priorityEngine';
import { getYouTubeThumbnailUrl, parseYouTubeUrl } from '../../services/youtube';
import {
  CHAPTER_DIFFICULTIES,
  CHAPTER_PRIORITIES,
  CHAPTER_STATUSES,
  type Chapter,
  type ChapterDifficulty,
  type ChapterPriority,
  type ChapterStatus,
  type LectureRecord,
} from '../../types';

interface ChapterDetailModalProps {
  chapter: Chapter;
  allChapters: Chapter[];
  onSave: (updated: Chapter) => Promise<void>;
  onClose: () => void;
}

export function ChapterDetailModal({
  chapter,
  allChapters,
  onSave,
  onClose,
}: ChapterDetailModalProps) {
  const navigate = useNavigate();
  const allLectures = useLectures();
  const chapterLectures = allLectures.filter((l) => l.chapterId === chapter.id);
  const lectureSummary = aggregateChapterLectureProgress(
    chapter.id,
    allLectures,
  );

  const [lectureFormOpen, setLectureFormOpen] = useState(false);
  const [editingLecture, setEditingLecture] = useState<LectureRecord | null>(
    null,
  );
  const [lecTitle, setLecTitle] = useState('');
  const [lecUrl, setLecUrl] = useState('');
  const [lecError, setLecError] = useState<string | null>(null);

  const [manualOverride, setManualOverride] = useState<'AUTO' | ChapterPriority>(
    chapter.manualPriorityOverride ?? 'AUTO',
  );
  const [userDifficulty, setUserDifficulty] = useState<ChapterDifficulty>(
    chapter.userDifficulty ?? 'MODERATE',
  );
  const [status, setStatus] = useState<ChapterStatus>(chapter.status);
  const [confidence, setConfidence] = useState(chapter.confidence);
  const [pyqsAttempted, setPyqsAttempted] = useState(
    String(chapter.pyqsAttempted),
  );
  const [pyqsCorrect, setPyqsCorrect] = useState(String(chapter.pyqsCorrect));
  const [lastRevisionDate, setLastRevisionDate] = useState(
    chapter.lastRevisionDate ?? '',
  );
  const [notes, setNotes] = useState(chapter.notes);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const previewEvaluation = evaluateChapterPriority(
    {
      ...chapter,
      status,
      confidence,
      userDifficulty,
      pyqsAttempted: Number(pyqsAttempted) || 0,
      pyqsCorrect: Number(pyqsCorrect) || 0,
      lastRevisionDate: lastRevisionDate.trim() ? lastRevisionDate : null,
      manualPriorityOverride:
        manualOverride === 'AUTO' ? null : manualOverride,
    },
    allChapters,
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const transitioned =
      status !== chapter.status
        ? transitionChapterStatus(chapter, status)
        : chapter;

    const candidate: Chapter = {
      ...transitioned,
      priority: previewEvaluation.effectivePriority,
      manualPriorityOverride:
        manualOverride === 'AUTO' ? null : manualOverride,
      userDifficulty,
      status,
      confidence,
      pyqsAttempted: Number(pyqsAttempted) || 0,
      pyqsCorrect: Number(pyqsCorrect) || 0,
      lastRevisionDate: lastRevisionDate.trim() ? lastRevisionDate : null,
      notes,
      updatedAt: new Date().toISOString(),
    };

    const parsed = chapterSchema.safeParse(candidate);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid chapter data');
      return;
    }

    try {
      setSaving(true);
      await onSave(parsed.data);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update chapter');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-300"
        >
          {error}
        </div>
      )}

      {/* Priority Transparency Box */}
      <div className="glass-subtle rounded-xl p-3 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-100">
            Intelligent Priority: {previewEvaluation.effectivePriority}
          </span>
          <div className="flex items-center gap-1">
            <Badge tone="blue">
              Derived: {previewEvaluation.derivedPriority}
            </Badge>
            <Badge tone="neutral">
              Personal: {previewEvaluation.personalWeaknessLabel}
            </Badge>
          </div>
        </div>
        <ul className="list-disc pl-4 text-[11px] text-slate-300 space-y-0.5">
          {previewEvaluation.reasons.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as ChapterStatus)}
        >
          {CHAPTER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </Select>

        <Select
          label="Priority Override"
          value={manualOverride}
          onChange={(e) =>
            setManualOverride(e.target.value as 'AUTO' | ChapterPriority)
          }
        >
          <option value="AUTO">
            Auto ({previewEvaluation.derivedPriority})
          </option>
          {CHAPTER_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              Manual: {p}
            </option>
          ))}
        </Select>
      </div>

      <Select
        label="User-Assessed Difficulty"
        value={userDifficulty}
        onChange={(e) => setUserDifficulty(e.target.value as ChapterDifficulty)}
      >
        {CHAPTER_DIFFICULTIES.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </Select>

      <p className="text-[11px] text-slate-500">
        Note: Marking a chapter REVISED never automatically marks it MASTERED.
      </p>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300">
            Confidence Rating
          </span>
          <span className="text-xs font-bold text-cyan-300 tabular-nums">
            {confidence} / 5
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => setConfidence(rating)}
              className={`min-h-[40px] rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                confidence === rating
                  ? 'border-cyan-400/50 bg-cyan-500/25 text-cyan-200'
                  : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {rating}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="PYQs Attempted"
          type="number"
          min={0}
          value={pyqsAttempted}
          onChange={(e) => setPyqsAttempted(e.target.value)}
        />
        <Input
          label="PYQs Correct"
          type="number"
          min={0}
          value={pyqsCorrect}
          onChange={(e) => setPyqsCorrect(e.target.value)}
        />
      </div>

      <Input
        label="Last Revision Date"
        type="date"
        value={lastRevisionDate}
        onChange={(e) => setLastRevisionDate(e.target.value)}
      />

      <Textarea
        label="Personal Notes"
        placeholder="Weak subtopics, formula gaps, NCERT exceptions..."
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      {/* LECTURE LIBRARY */}
      <div className="glass-subtle rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Video className="h-4 w-4 text-cyan-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-100">
              LECTURE LIBRARY
            </span>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setEditingLecture(null);
              setLecTitle('');
              setLecUrl('');
              setLecError(null);
              setLectureFormOpen((v) => !v);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Lecture
          </Button>
        </div>

        {lectureSummary.totalLectures > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-600 tabular-nums">
              <span>
                {lectureSummary.completedLectures}/
                {lectureSummary.totalLectures} lectures completed
              </span>
              <span className="font-bold">
                {lectureSummary.overallWatchedPercentage}% watched
              </span>
            </div>
            <ProgressBar
              value={lectureSummary.overallWatchedPercentage}
              max={100}
              tone={
                lectureSummary.completedLectures ===
                lectureSummary.totalLectures
                  ? 'green'
                  : 'blue'
              }
            />
          </div>
        )}

        {lectureFormOpen && (
          <div className="rounded-xl border border-cyan-400/30 bg-slate-950/60 p-2.5 space-y-2">
            {lecError && (
              <div className="rounded-lg border border-rose-400/30 bg-rose-500/15 px-2.5 py-1.5 text-xs text-rose-300">
                {lecError}
              </div>
            )}
            <Input
              label="Lecture Title"
              placeholder="e.g. PW Manzil Comeback — Part 1"
              value={lecTitle}
              onChange={(e) => setLecTitle(e.target.value)}
            />
            <Input
              label="YouTube URL"
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              value={lecUrl}
              onChange={(e) => setLecUrl(e.target.value)}
            />
            <div className="flex justify-end gap-1.5">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setLectureFormOpen(false);
                  setEditingLecture(null);
                }}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={async () => {
                  setLecError(null);
                  if (!lecTitle.trim()) {
                    setLecError('Lecture title is required.');
                    return;
                  }
                  const parsedUrl = parseYouTubeUrl(lecUrl);
                  if (!parsedUrl.ok) {
                    setLecError(parsedUrl.error);
                    return;
                  }
                  try {
                    if (editingLecture) {
                      await updateLectureDetailsRecord(editingLecture.id, {
                        title: lecTitle.trim(),
                        youtubeUrl: parsedUrl.canonicalUrl,
                      });
                    } else {
                      await createLectureRecord({
                        chapterId: chapter.id,
                        subject: chapter.subject,
                        chapterName: chapter.name,
                        title: lecTitle.trim(),
                        youtubeUrl: parsedUrl.canonicalUrl,
                      });
                    }
                    setLectureFormOpen(false);
                    setEditingLecture(null);
                    setLecTitle('');
                    setLecUrl('');
                  } catch (err: unknown) {
                    setLecError(
                      err instanceof Error
                        ? err.message
                        : 'Failed to save lecture',
                    );
                  }
                }}
              >
                {editingLecture ? 'Update' : 'Save Lecture'}
              </Button>
            </div>
          </div>
        )}

        {chapterLectures.length === 0 ? (
          <p className="text-[11px] text-slate-500">
            No YouTube lectures linked to this chapter yet.
          </p>
        ) : (
          <div className="space-y-2">
            {chapterLectures.map((lec) => (
              <div
                key={lec.id}
                className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-slate-950/50 p-2"
              >
                <img
                  src={getYouTubeThumbnailUrl(lec.youtubeVideoId)}
                  alt={lec.title}
                  className="h-12 w-18 shrink-0 rounded-lg border border-white/15 object-cover bg-slate-900"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-slate-100">
                    {lec.title}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400 tabular-nums">
                    <Badge
                      tone={
                        lec.status === 'COMPLETED'
                          ? 'green'
                          : lec.status === 'UNAVAILABLE'
                            ? 'rose'
                            : lec.status === 'IN_PROGRESS'
                              ? 'blue'
                              : 'neutral'
                      }
                    >
                      {lec.status}
                    </Badge>
                    <span>{lec.watchedPercentage}%</span>
                    <span>Pos: {formatVideoTime(lec.lastPositionSeconds)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-1">
                    <Button
                      size="sm"
                      onClick={() => {
                        onClose();
                        navigate(`/lectures/${lec.id}`);
                      }}
                    >
                      <Play className="h-3 w-3" />
                      Resume
                    </Button>
                    <button
                      type="button"
                      aria-label="Edit lecture URL"
                      onClick={() => {
                        setEditingLecture(lec);
                        setLecTitle(lec.title);
                        setLecUrl(lec.youtubeUrl);
                        setLecError(null);
                        setLectureFormOpen(true);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete lecture"
                      onClick={() => void deleteLectureRecord(lec.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save Chapter'}
        </Button>
      </div>
    </form>
  );
}
