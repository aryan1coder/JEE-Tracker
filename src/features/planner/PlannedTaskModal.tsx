import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { plannedTaskSchema } from '../../schemas';
import {
  CHAPTER_PRIORITIES,
  PLANNED_TASK_TYPES,
  SUBJECTS,
  type Chapter,
  type ChapterPriority,
  type PlannedTask,
  type PlannedTaskType,
  type Subject,
} from '../../types';
import { getTodayIsoDate } from '../../utils/date';
import { generateId } from '../../utils/format';

interface PlannedTaskModalProps {
  chapters: Chapter[];
  defaultDate?: string;
  initial?: PlannedTask | null;
  onSave: (task: PlannedTask) => Promise<void>;
  onCancel: () => void;
}

export function PlannedTaskModal({
  chapters,
  defaultDate,
  initial,
  onSave,
  onCancel,
}: PlannedTaskModalProps) {
  const initialSubject: Subject = initial?.subject ?? 'Physics';
  const defaultChapter = chapters.find((c) => c.subject === initialSubject);

  const [date, setDate] = useState(
    initial?.date ?? defaultDate ?? getTodayIsoDate(),
  );
  const [subject, setSubject] = useState<Subject>(initialSubject);
  const [chapterId, setChapterId] = useState(
    initial?.chapterId ?? defaultChapter?.id ?? '',
  );
  const [taskType, setTaskType] = useState<PlannedTaskType>(
    initial?.taskType ?? 'CONCEPT',
  );
  const [priority, setPriority] = useState<ChapterPriority>(
    initial?.priority ?? 'HIGH',
  );
  const [title, setTitle] = useState(initial?.title ?? '');
  const [durationMinutes, setDurationMinutes] = useState(
    String(initial?.durationMinutes ?? 60),
  );
  const [targetQuestions, setTargetQuestions] = useState(
    String(initial?.targetQuestions ?? 15),
  );
  const [description, setDescription] = useState(initial?.description ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const subjectChapters = chapters.filter((c) => c.subject === subject);

  const handleSubjectChange = (next: Subject) => {
    setSubject(next);
    const first = chapters.find((c) => c.subject === next);
    setChapterId(first?.id ?? '');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const ch = chapters.find((c) => c.id === chapterId);
    if (!ch) {
      setError('Please select a chapter from the official syllabus.');
      return;
    }

    const nowIso = new Date().toISOString();
    const candidate: PlannedTask = {
      id: initial?.id ?? generateId('plan_task'),
      planId: initial?.planId ?? null,
      date,
      originalDate: initial?.originalDate ?? date,
      subject,
      chapterId: ch.id,
      chapterName: ch.name,
      title,
      taskType,
      description,
      durationMinutes: Number(durationMinutes) || 0,
      targetQuestions: Number(targetQuestions) || 0,
      priority,
      status: initial?.status ?? 'NOT_STARTED',
      completedAt: initial?.completedAt ?? null,
      notes,
      skipReason: initial?.skipReason ?? '',
      rescheduleCount: initial?.rescheduleCount ?? 0,
      createdAt: initial?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };

    const parsed = plannedTaskSchema.safeParse(candidate);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid task input');
      return;
    }

    try {
      setSaving(true);
      await onSave(parsed.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save task');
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
        {subjectChapters.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} ({c.classLevel})
          </option>
        ))}
      </Select>

      <Input
        label="Task Title"
        placeholder="e.g. Solve 2023-2025 PYQs"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />

      <div className="grid grid-cols-2 gap-3">
        <Select
          label="Task Type"
          value={taskType}
          onChange={(e) => setTaskType(e.target.value as PlannedTaskType)}
        >
          {PLANNED_TASK_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
        <Select
          label="Priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as ChapterPriority)}
        >
          {CHAPTER_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Duration (min)"
          type="number"
          min={1}
          max={720}
          value={durationMinutes}
          onChange={(e) => setDurationMinutes(e.target.value)}
        />
        <Input
          label="Target Questions"
          type="number"
          min={0}
          max={500}
          value={targetQuestions}
          onChange={(e) => setTargetQuestions(e.target.value)}
        />
      </div>

      <Textarea
        label="Description"
        placeholder="Specific subtopics or instructions..."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <Input
        label="Notes"
        placeholder="Optional execution notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Update Task' : 'Add Task'}
        </Button>
      </div>
    </form>
  );
}
