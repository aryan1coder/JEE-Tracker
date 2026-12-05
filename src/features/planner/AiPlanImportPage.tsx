import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardPaste,
  FileJson,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { StatCard } from '../../components/ui/StatCard';
import {
  useChapters,
  usePlannedTasks,
  useProfile,
} from '../../hooks/useDatabase';
import {
  executeAiPlanImport,
  validateAndPreviewAiPlan,
  type AiPlanValidationResult,
  type ImportExecutionResult,
  type PlanImportMode,
} from '../../services/planImporter';
import { formatDisplayDate } from '../../utils/date';
import { formatDuration } from '../../utils/format';

export function AiPlanImportPage() {
  const navigate = useNavigate();
  const profile = useProfile();
  const chapters = useChapters();
  const existingTasks = usePlannedTasks();

  const [rawJson, setRawJson] = useState('');
  const [validation, setValidation] = useState<AiPlanValidationResult | null>(
    null,
  );
  const [mode, setMode] = useState<PlanImportMode>('replace_future');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importResult, setImportResult] =
    useState<ImportExecutionResult | null>(null);

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setRawJson(text);
        setValidation(null);
      }
    } catch {
      // Clipboard read may be denied on some browsers; user can paste manually
    }
  };

  const handleValidate = () => {
    setImportError(null);
    setImportResult(null);
    const res = validateAndPreviewAiPlan(
      rawJson,
      existingTasks,
      chapters,
      profile.dailyCapacityMinutes ?? 360,
    );
    setValidation(res);
  };

  const handleConfirmImport = async () => {
    if (!validation || !validation.ok) return;
    setImportError(null);
    try {
      setImporting(true);
      const result = await executeAiPlanImport({
        mode,
        normalizedTasks: validation.normalizedTasks,
        normalizedDays: validation.normalizedDays,
      });
      setImportResult(result);
    } catch (err: unknown) {
      setImportError(
        err instanceof Error
          ? err.message
          : 'Database transaction failed. Existing data was not modified.',
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <Link
            to="/planner"
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Planner
          </Link>
          <h1 className="mt-1 text-lg font-bold text-slate-50">
            Import AI Study Plan
          </h1>
          <p className="text-xs text-slate-400">
            Paste ChatGPT&apos;s JSON plan, validate against the official
            syllabus, preview, and import atomically.
          </p>
        </div>
      </div>

      {/* Step 7: Success Summary */}
      {importResult && (
        <Card className="border-emerald-400/35 bg-emerald-500/12 space-y-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-50">
                Plan Imported Successfully
              </h2>
              <p className="mt-0.5 text-xs text-slate-200">
                Added <strong>{importResult.addedCount}</strong> planned
                task(s) to IndexedDB.
                {importResult.removedFutureCount > 0 &&
                  ` Replaced ${importResult.removedFutureCount} future uncompleted task(s).`}
                {importResult.skippedDuplicates > 0 &&
                  ` Skipped ${importResult.skippedDuplicates} duplicate task(s).`}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Completed study sessions and mock test history were preserved.
              </p>
            </div>
          </div>
          <Button onClick={() => navigate('/planner')} fullWidth>
            Open JEE Planner
          </Button>
        </Card>
      )}

      {/* Step 1: Paste JSON */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge tone="cyan">Step 1</Badge>
            <h2 className="text-sm font-bold text-slate-100">
              Paste Plan JSON
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void handlePasteClipboard()}
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              Paste
            </Button>
            <Link to="/export">
              <Button size="sm" variant="ghost">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                Get Prompt
              </Button>
            </Link>
          </div>
        </div>

        <textarea
          aria-label="AI Plan JSON"
          placeholder='Paste JSON starting with { "schema_version": "1.0", ... }'
          value={rawJson}
          onChange={(e) => {
            setRawJson(e.target.value);
            setValidation(null);
            setImportResult(null);
          }}
          className="min-h-[180px] w-full rounded-xl border border-white/12 bg-slate-950/70 p-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />

        <Button onClick={handleValidate} fullWidth>
          <FileJson className="h-4 w-4" />
          Validate &amp; Preview Plan
        </Button>
      </Card>

      {/* Step 2: Validation Errors */}
      {validation && !validation.ok && (
        <Card className="border-rose-400/35 bg-rose-500/12 space-y-2">
          <div className="flex items-center gap-2 text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <h2 className="text-sm font-bold">
              Validation Failed ({validation.errors.length} issue
              {validation.errors.length > 1 ? 's' : ''})
            </h2>
          </div>
          <p className="text-xs text-rose-200">
            No tasks were imported. Fix the issues below in your JSON and
            validate again:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-xs text-rose-200">
            {validation.errors.slice(0, 20).map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
          {validation.errors.length > 20 && (
            <p className="text-xs font-medium text-rose-300">
              ...and {validation.errors.length - 20} more error(s).
            </p>
          )}
        </Card>
      )}

      {/* Step 3 & 4: Preview + Mode Selection */}
      {validation && validation.ok && !importResult && (
        <>
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Badge tone="green">Valid Schema v1.0</Badge>
                <h2 className="mt-1 text-base font-bold text-slate-50">
                  {validation.preview.title}
                </h2>
                <p className="text-xs text-slate-400">
                  {formatDisplayDate(validation.preview.startDate)} –{' '}
                  {formatDisplayDate(validation.preview.endDate)} · Target:{' '}
                  {validation.preview.targetScore}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatCard
                label="Total Days"
                value={validation.preview.totalDays}
              />
              <StatCard
                label="Total Tasks"
                value={validation.preview.totalTasks}
                accent
              />
              <StatCard
                label="Mock Tests"
                value={validation.preview.mockTests}
              />
              <StatCard
                label="Revisions"
                value={validation.preview.revisionSessions}
              />
            </div>

            <div className="glass-subtle grid grid-cols-3 gap-2 rounded-xl p-2.5 text-center text-xs tabular-nums">
              <div>
                <div className="text-[10px] font-semibold text-slate-400">
                  Physics
                </div>
                <div className="font-bold text-slate-100">
                  {validation.preview.physicsTasks}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-400">
                  Chemistry
                </div>
                <div className="font-bold text-slate-100">
                  {validation.preview.chemistryTasks}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-400">
                  Maths
                </div>
                <div className="font-bold text-slate-100">
                  {validation.preview.mathsTasks}
                </div>
              </div>
            </div>

            {validation.preview.warnings.length > 0 && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/12 p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-200">
                  <AlertTriangle className="h-4 w-4" />
                  Warnings ({validation.preview.warnings.length})
                </div>
                <ul className="list-disc pl-4 text-xs text-amber-100 space-y-0.5">
                  {validation.preview.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Daily Workload Distribution
              </h3>
              <div className="max-h-48 overflow-y-auto divide-y divide-white/10 rounded-xl border border-white/12 bg-slate-950/50">
                {validation.preview.dailyWorkload.map((day) => (
                  <div
                    key={day.date}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-100">
                        Day {day.dayNumber} · {formatDisplayDate(day.date)}
                      </span>
                      <div className="truncate text-[11px] text-slate-400">
                        {day.theme}
                      </div>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <span
                        className={`font-semibold ${
                          day.overCapacity ? 'text-amber-300' : 'text-slate-200'
                        }`}
                      >
                        {formatDuration(day.totalMinutes)}
                      </span>
                      <div className="text-[10px] text-slate-400">
                        {day.taskCount} task(s)
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge tone="cyan">Step 4</Badge>
              <h2 className="text-sm font-bold text-slate-100">
                Choose Import Mode
              </h2>
            </div>

            <div className="space-y-2">
              <label className="flex items-start gap-2.5 rounded-xl border border-white/12 bg-white/5 p-3 cursor-pointer hover:bg-white/8">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'replace_future'}
                  onChange={() => setMode('replace_future')}
                  className="mt-0.5 h-4 w-4 accent-cyan-400"
                />
                <div className="text-xs">
                  <div className="font-bold text-slate-100">
                    Replace existing FUTURE planned tasks
                  </div>
                  <div className="text-slate-400">
                    Replaces uncompleted planned tasks from today onward.
                    Preserves completed tasks, study sessions, and mock history.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-white/12 bg-white/5 p-3 cursor-pointer hover:bg-white/8">
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'merge'}
                  onChange={() => setMode('merge')}
                  className="mt-0.5 h-4 w-4 accent-cyan-400"
                />
                <div className="text-xs">
                  <div className="font-bold text-slate-100">
                    Merge with existing plan
                  </div>
                  <div className="text-slate-400">
                    Keeps all existing planned tasks and adds new non-duplicate
                    tasks.
                  </div>
                </div>
              </label>
            </div>

            {importError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-300"
              >
                {importError}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                onClick={() => {
                  setValidation(null);
                  navigate('/planner');
                }}
              >
                Cancel Import
              </Button>
              <Button
                onClick={() => void handleConfirmImport()}
                disabled={importing}
              >
                {importing ? 'Importing...' : 'Confirm & Save Plan'}
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
