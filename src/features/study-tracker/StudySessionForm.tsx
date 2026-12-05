import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { studySessionInputSchema } from '../../schemas';
import {
  SUBJECTS,
  type Chapter,
  type StudySession,
  type Subject,
} from '../../types';
import { getTodayIsoDate } from '../../utils/date';

interface StudySessionFormProps {
  chapters: Chapter[];
  initial?: StudySession | null;
  onSubmit: (
    values: Omit<StudySession, 'id' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>;
  onCancel: () => void;
}

export function StudySessionForm({
  chapters,
  initial,
  onSubmit,
  onCancel,
}: StudySessionFormProps) {
  const defaultSubject: Subject = initial?.subject ?? 'Physics';
  const subjectChapters = chapters.filter((c) => c.subject === defaultSubject);

  const [date, setDate] = useState(initial?.date ?? getTodayIsoDate());
  const [subject, setSubject] = useState<Subject>(defaultSubject);
  const [chapterId, setChapterId] = useState(
    initial?.chapterId ?? subjectChapters[0]?.id ?? '',
  );
  const [lecturesCompleted, setLecturesCompleted] = useState(
    String(initial?.lecturesCompleted ?? 0),
  );
  const [pyqsAttempted, setPyqsAttempted] = useState(
    String(initial?.pyqsAttempted ?? 0),
  );
  const [pyqsCorrect, setPyqsCorrect] = useState(
    String(initial?.pyqsCorrect ?? 0),
  );
  const [pyqsIncorrect, setPyqsIncorrect] = useState(
    String(initial?.pyqsIncorrect ?? 0),
  );
  const [revisionSessions, setRevisionSessions] = useState(
    String(initial?.revisionSessions ?? 0),
  );
  const [durationMinutes, setDurationMinutes] = useState(
    String(initial?.durationMinutes ?? 60),
  );
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [completed, setCompleted] = useState(initial?.completed ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredChapters = chapters.filter((c) => c.subject === subject);

  const handleSubjectChange = (nextSubject: Subject) => {
    setSubject(nextSubject);
    const first = chapters.find((c) => c.subject === nextSubject);
    setChapterId(first?.id ?? '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const selectedChapter = chapters.find((c) => c.id === chapterId);
    if (!selectedChapter) {
      setError('Please select a valid chapter.');
      return;
    }

    const payload = {
      date,
      subject,
      chapterId: selectedChapter.id,
      chapterName: selectedChapter.name,
      lecturesCompleted: Number(lecturesCompleted) || 0,
      pyqsAttempted: Number(pyqsAttempted) || 0,
      pyqsCorrect: Number(pyqsCorrect) || 0,
      pyqsIncorrect: Number(pyqsIncorrect) || 0,
      revisionSessions: Number(revisionSessions) || 0,
      durationMinutes: Number(durationMinutes) || 0,
      notes,
      completed,
    };

    const parsed = studySessionInputSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid study session input');
      return;
    }

    try {
      setSaving(true);
      await onSubmit(parsed.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save session');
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

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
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
      </div>

      <Select
        label="Chapter"
        value={chapterId}
        onChange={(e) => setChapterId(e.target.value)}
      >
        {filteredChapters.map((ch) => (
          <option key={ch.id} value={ch.id}>
            {ch.name} ({ch.classLevel})
          </option>
        ))}
      </Select>

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Duration (minutes)"
          type="number"
          min={0}
          max={1440}
          value={durationMinutes}
          onChange={(e) => setDurationMinutes(e.target.value)}
        />
        <Input
          label="Lectures Completed"
          type="number"
          min={0}
          max={50}
          value={lecturesCompleted}
          onChange={(e) => setLecturesCompleted(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Input
          label="PYQs Attempted"
          type="number"
          min={0}
          max={1000}
          value={pyqsAttempted}
          onChange={(e) => setPyqsAttempted(e.target.value)}
        />
        <Input
          label="PYQs Correct"
          type="number"
          min={0}
          max={1000}
          value={pyqsCorrect}
          onChange={(e) => setPyqsCorrect(e.target.value)}
        />
        <Input
          label="PYQs Incorrect"
          type="number"
          min={0}
          max={1000}
          value={pyqsIncorrect}
          onChange={(e) => setPyqsIncorrect(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 items-end">
        <Input
          label="Revision Sessions"
          type="number"
          min={0}
          max={50}
          value={revisionSessions}
          onChange={(e) => setRevisionSessions(e.target.value)}
        />
        <label className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/12 bg-slate-950/60 px-3 text-sm font-medium text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={completed}
            onChange={(e) => setCompleted(e.target.checked)}
            className="h-4 w-4 rounded accent-cyan-400"
          />
          Task Completed
        </label>
      </div>

      <Textarea
        label="Notes"
        placeholder="Key formulas revised, mistakes made, or next step..."
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Update Session' : 'Save Session'}
        </Button>
      </div>
    </form>
  );
}
