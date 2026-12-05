import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { mockTestInputSchema } from '../../schemas';
import { calculateScoreFromCounts } from '../../services/mockCalculations';
import {
  MISTAKE_CATEGORIES,
  type MarkingScheme,
  type MistakeCategory,
  type MockTest,
} from '../../types';
import { getTodayIsoDate } from '../../utils/date';

interface MockTestFormProps {
  defaultScheme: MarkingScheme;
  initial?: MockTest | null;
  onSubmit: (
    values: Omit<MockTest, 'id' | 'createdAt' | 'updatedAt'>,
  ) => Promise<void>;
  onCancel: () => void;
}

export function MockTestForm({
  defaultScheme,
  initial,
  onSubmit,
  onCancel,
}: MockTestFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [date, setDate] = useState(initial?.date ?? getTodayIsoDate());
  const [source, setSource] = useState(initial?.source ?? 'NTA PYQ Shift');
  const [timeSpentMinutes, setTimeSpentMinutes] = useState(
    String(initial?.timeSpentMinutes ?? 180),
  );

  const [physicsMarks, setPhysicsMarks] = useState(
    String(initial?.physicsMarks ?? 0),
  );
  const [chemistryMarks, setChemistryMarks] = useState(
    String(initial?.chemistryMarks ?? 0),
  );
  const [mathematicsMarks, setMathematicsMarks] = useState(
    String(initial?.mathematicsMarks ?? 0),
  );

  const [correctAnswers, setCorrectAnswers] = useState(
    String(initial?.correctAnswers ?? 0),
  );
  const [incorrectAnswers, setIncorrectAnswers] = useState(
    String(initial?.incorrectAnswers ?? 0),
  );
  const [unattemptedQuestions, setUnattemptedQuestions] = useState(
    String(initial?.unattemptedQuestions ?? 75),
  );

  const [useCustomScheme, setUseCustomScheme] = useState(
    initial
      ? initial.markingScheme.correctMarks !== defaultScheme.correctMarks ||
          initial.markingScheme.incorrectMarks !==
            defaultScheme.incorrectMarks ||
          initial.markingScheme.unattemptedMarks !==
            defaultScheme.unattemptedMarks
      : false,
  );
  const [correctMarks, setCorrectMarks] = useState(
    String(initial?.markingScheme.correctMarks ?? defaultScheme.correctMarks),
  );
  const [incorrectMarks, setIncorrectMarks] = useState(
    String(
      initial?.markingScheme.incorrectMarks ?? defaultScheme.incorrectMarks,
    ),
  );
  const [unattemptedMarks, setUnattemptedMarks] = useState(
    String(
      initial?.markingScheme.unattemptedMarks ?? defaultScheme.unattemptedMarks,
    ),
  );

  const [mistakeCategories, setMistakeCategories] = useState<MistakeCategory[]>(
    initial?.mistakeCategories ?? [],
  );
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const pNum = Number(physicsMarks) || 0;
  const cNum = Number(chemistryMarks) || 0;
  const mNum = Number(mathematicsMarks) || 0;
  const totalMarks = pNum + cNum + mNum;

  const scheme: MarkingScheme = {
    correctMarks: Number(correctMarks),
    incorrectMarks: Number(incorrectMarks),
    unattemptedMarks: Number(unattemptedMarks),
  };

  const expectedFromCounts = calculateScoreFromCounts(
    Number(correctAnswers) || 0,
    Number(incorrectAnswers) || 0,
    Number(unattemptedQuestions) || 0,
    scheme,
  );

  const toggleMistake = (cat: MistakeCategory) => {
    setMistakeCategories((prev) =>
      prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload = {
      name,
      date,
      physicsMarks: pNum,
      chemistryMarks: cNum,
      mathematicsMarks: mNum,
      totalMarks,
      correctAnswers: Number(correctAnswers) || 0,
      incorrectAnswers: Number(incorrectAnswers) || 0,
      unattemptedQuestions: Number(unattemptedQuestions) || 0,
      timeSpentMinutes: Number(timeSpentMinutes) || 0,
      source,
      notes,
      mistakeCategories,
      markingScheme: scheme,
    };

    const parsed = mockTestInputSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid mock test input');
      return;
    }

    try {
      setSaving(true);
      await onSubmit(parsed.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save mock test');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <Input
        label="Test Name"
        placeholder="e.g. JEE Main Jan 2025 Shift 1"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Test Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
        <Input
          label="Time Spent (min)"
          type="number"
          min={1}
          max={600}
          value={timeSpentMinutes}
          onChange={(e) => setTimeSpentMinutes(e.target.value)}
          required
        />
      </div>

      <Input
        label="Test Source"
        placeholder="e.g. NTA Abhyas, PYQ Shift, Allen, MathonGo"
        value={source}
        onChange={(e) => setSource(e.target.value)}
        required
      />

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            Subject-wise Marks
          </span>
          <span className="text-xs font-bold text-blue-700 tabular-nums">
            Total: {totalMarks}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Input
            label="Physics"
            type="number"
            value={physicsMarks}
            onChange={(e) => setPhysicsMarks(e.target.value)}
          />
          <Input
            label="Chemistry"
            type="number"
            value={chemistryMarks}
            onChange={(e) => setChemistryMarks(e.target.value)}
          />
          <Input
            label="Maths"
            type="number"
            value={mathematicsMarks}
            onChange={(e) => setMathematicsMarks(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            Question Breakdown
          </span>
          <span
            className={`text-xs font-semibold tabular-nums ${
              Math.abs(expectedFromCounts - totalMarks) < 0.01
                ? 'text-emerald-700'
                : 'text-amber-700'
            }`}
          >
            Scheme calc: {expectedFromCounts}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Input
            label="Correct"
            type="number"
            min={0}
            value={correctAnswers}
            onChange={(e) => setCorrectAnswers(e.target.value)}
          />
          <Input
            label="Incorrect"
            type="number"
            min={0}
            value={incorrectAnswers}
            onChange={(e) => setIncorrectAnswers(e.target.value)}
          />
          <Input
            label="Unattempted"
            type="number"
            min={0}
            value={unattemptedQuestions}
            onChange={(e) => setUnattemptedQuestions(e.target.value)}
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={useCustomScheme}
            onChange={(e) => setUseCustomScheme(e.target.checked)}
            className="h-4 w-4 rounded accent-blue-600"
          />
          Custom marking scheme (default +{defaultScheme.correctMarks},{' '}
          {defaultScheme.incorrectMarks}, {defaultScheme.unattemptedMarks})
        </label>

        {useCustomScheme && (
          <div className="grid grid-cols-3 gap-2 pt-1">
            <Input
              label="+ Correct"
              type="number"
              value={correctMarks}
              onChange={(e) => setCorrectMarks(e.target.value)}
            />
            <Input
              label="- Incorrect"
              type="number"
              value={incorrectMarks}
              onChange={(e) => setIncorrectMarks(e.target.value)}
            />
            <Input
              label="Unattempted"
              type="number"
              value={unattemptedMarks}
              onChange={(e) => setUnattemptedMarks(e.target.value)}
            />
          </div>
        )}
      </div>

      <div>
        <span className="text-xs font-semibold text-slate-700">
          Repeated Mistake Categories
        </span>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {MISTAKE_CATEGORIES.map((cat) => {
            const active = mistakeCategories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => toggleMistake(cat)}
                className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <Textarea
        label="Post-Test Notes"
        placeholder="Which chapters cost negative marks? Time management observations..."
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Update Mock' : 'Save Mock Test'}
        </Button>
      </div>
    </form>
  );
}
