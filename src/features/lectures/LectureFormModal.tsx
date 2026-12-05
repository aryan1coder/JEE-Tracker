import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { parseYouTubeUrl } from '../../services/youtube';
import { SUBJECTS, type Chapter, type LectureRecord, type Subject } from '../../types';

interface LectureFormModalProps {
  chapters: Chapter[];
  defaultChapter?: Chapter | null;
  initial?: LectureRecord | null;
  onSave: (data: {
    chapterId: string;
    subject: Subject;
    chapterName: string;
    title: string;
    youtubeUrl: string;
  }) => Promise<void>;
  onCancel: () => void;
}

export function LectureFormModal({
  chapters,
  defaultChapter,
  initial,
  onSave,
  onCancel,
}: LectureFormModalProps) {
  const initSubject: Subject =
    initial?.subject ?? defaultChapter?.subject ?? 'Physics';
  const initChapter =
    chapters.find(
      (c) => c.id === (initial?.chapterId ?? defaultChapter?.id),
    ) ?? chapters.find((c) => c.subject === initSubject);

  const [subject, setSubject] = useState<Subject>(initSubject);
  const [chapterId, setChapterId] = useState(initChapter?.id ?? '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [youtubeUrl, setYoutubeUrl] = useState(initial?.youtubeUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const subjectChapters = chapters.filter((c) => c.subject === subject);
  const lockChapter = Boolean(initial || defaultChapter);

  const handleSubjectChange = (next: Subject) => {
    setSubject(next);
    const first = chapters.find((c) => c.subject === next);
    setChapterId(first?.id ?? '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Lecture title is required.');
      return;
    }

    const parsedUrl = parseYouTubeUrl(youtubeUrl);
    if (!parsedUrl.ok) {
      setError(parsedUrl.error);
      return;
    }

    const ch = chapters.find((c) => c.id === chapterId);
    if (!ch) {
      setError('Please select a chapter.');
      return;
    }

    try {
      setSaving(true);
      await onSave({
        chapterId: ch.id,
        subject: ch.subject,
        chapterName: ch.name,
        title: title.trim(),
        youtubeUrl: parsedUrl.canonicalUrl,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save lecture');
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

      {!lockChapter && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            label="Subject"
            value={subject}
            onChange={(e) => handleSubjectChange(e.target.value as Subject)}
          >
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          <Select
            label="Chapter"
            value={chapterId}
            onChange={(e) => setChapterId(e.target.value)}
          >
            {subjectChapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
      )}

      <Input
        label="Lecture Title"
        placeholder="e.g. PW Manzil Comeback — Electrostatics One Shot"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />

      <Input
        label="YouTube URL"
        type="url"
        placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
        value={youtubeUrl}
        onChange={(e) => setYoutubeUrl(e.target.value)}
        hint="Supports youtube.com/watch, youtu.be, and embeddable Shorts URLs."
        required
      />

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Update Lecture' : 'Add Lecture'}
        </Button>
      </div>
    </form>
  );
}
