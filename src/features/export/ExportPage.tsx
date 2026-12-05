import { Check, Copy, Download, FileSpreadsheet, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import {
  useChapters,
  useLectures,
  useMockTests,
  usePlannedDays,
  usePlannedTasks,
  useProfile,
  useStudySessions,
} from '../../hooks/useDatabase';
import {
  exportCurrentPlanAsJson,
  exportCurrentPlanAsMarkdown,
  generateChaptersCsv,
  generateChatGptJsonReport,
  generateChatGptMarkdownReport,
  generateChatGptPlanRequestPrompt,
  generateMockTestsCsv,
  generateStudySessionsCsv,
} from '../../services/exportReport';
import { getTodayIsoDate } from '../../utils/date';
import { downloadTextFile } from '../../utils/download';

type ExportSection = 'analysis' | 'plan-request' | 'current-plan';
type ExportFormat = 'markdown' | 'json' | 'csv';
type CsvTarget = 'study' | 'mocks' | 'chapters';

export function ExportPage() {
  const profile = useProfile();
  const chapters = useChapters();
  const studySessions = useStudySessions();
  const mockTests = useMockTests();
  const plannedTasks = usePlannedTasks();
  const plannedDays = usePlannedDays();
  const lectures = useLectures();

  const [section, setSection] = useState<ExportSection>('analysis');
  const [mode, setMode] = useState<'complete' | 'latest-mock'>('complete');
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [planFormat, setPlanFormat] = useState<'json' | 'markdown'>('json');
  const [csvTarget, setCsvTarget] = useState<CsvTarget>('study');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [copied, setCopied] = useState(false);

  const reportContent = useMemo(() => {
    if (section === 'plan-request') {
      return generateChatGptPlanRequestPrompt({
        profile,
        chapters,
        mockTests,
        plannedTasks,
      });
    }

    if (section === 'current-plan') {
      if (planFormat === 'json') {
        return exportCurrentPlanAsJson({
          profile,
          plannedTasks,
          plannedDays,
        });
      }
      return exportCurrentPlanAsMarkdown({
        profile,
        plannedTasks,
        plannedDays,
      });
    }

    const bundle = {
      profile,
      chapters,
      studySessions,
      mockTests,
      plannedTasks,
      lectures,
    };
    const options = {
      mode,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    };

    if (format === 'markdown') {
      return generateChatGptMarkdownReport(bundle, options);
    }
    if (format === 'json') {
      return generateChatGptJsonReport(bundle, options);
    }
    if (csvTarget === 'study') {
      return generateStudySessionsCsv(studySessions);
    }
    if (csvTarget === 'mocks') {
      return generateMockTestsCsv(mockTests);
    }
    return generateChaptersCsv(chapters);
  }, [
    section,
    profile,
    chapters,
    studySessions,
    mockTests,
    plannedTasks,
    plannedDays,
    mode,
    format,
    planFormat,
    csvTarget,
    startDate,
    endDate,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleDownload = () => {
    const stamp = getTodayIsoDate();
    if (section === 'plan-request') {
      downloadTextFile(
        `jee-2027-plan-request-prompt-${stamp}.txt`,
        reportContent,
        'text/plain;charset=utf-8',
      );
      return;
    }

    if (section === 'current-plan') {
      if (planFormat === 'json') {
        downloadTextFile(
          `jee-2027-current-plan-${stamp}.json`,
          reportContent,
          'application/json;charset=utf-8',
        );
      } else {
        downloadTextFile(
          `jee-2027-current-plan-${stamp}.md`,
          reportContent,
          'text/markdown;charset=utf-8',
        );
      }
      return;
    }

    if (format === 'markdown') {
      downloadTextFile(
        `jee-2027-chatgpt-report-${stamp}.md`,
        reportContent,
        'text/markdown;charset=utf-8',
      );
      return;
    }
    if (format === 'json') {
      downloadTextFile(
        `jee-2027-chatgpt-report-${stamp}.json`,
        reportContent,
        'application/json;charset=utf-8',
      );
      return;
    }
    downloadTextFile(
      `jee-2027-${csvTarget}-${stamp}.csv`,
      reportContent,
      'text/csv;charset=utf-8',
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-bold text-slate-50">
            ChatGPT Export &amp; Plan Loop
          </h1>
          <Badge tone="cyan">Zero API Cost</Badge>
        </div>
        <p className="text-xs text-slate-400">
          Export progress for ChatGPT analysis, generate a plan prompt, or
          export your current planner.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => setSection('analysis')}
          className={`min-h-[42px] rounded-xl border px-2 text-xs font-semibold cursor-pointer ${
            section === 'analysis'
              ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
              : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          Analysis Report
        </button>
        <button
          type="button"
          onClick={() => setSection('plan-request')}
          className={`min-h-[42px] rounded-xl border px-2 text-xs font-semibold cursor-pointer ${
            section === 'plan-request'
              ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
              : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          Plan Request
        </button>
        <button
          type="button"
          onClick={() => setSection('current-plan')}
          className={`min-h-[42px] rounded-xl border px-2 text-xs font-semibold cursor-pointer ${
            section === 'current-plan'
              ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
              : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          Current Plan
        </button>
      </div>

      {/* Primary Action Card */}
      <Card className="border-cyan-400/30 bg-gradient-to-br from-blue-500/15 to-cyan-500/10">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-slate-950">
            {section === 'plan-request' ? (
              <Sparkles className="h-5 w-5" />
            ) : (
              <FileSpreadsheet className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-50">
              {section === 'analysis' && 'EXPORT REPORT FOR CHATGPT'}
              {section === 'plan-request' &&
                'GENERATE PLAN REQUEST FOR CHATGPT'}
              {section === 'current-plan' && 'EXPORT CURRENT PLAN'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              {section === 'analysis' &&
                'Includes your profile, sprint window, study history, chapter statuses, PYQ accuracy, mock tests, weak chapters, and anti-hallucination prompt.'}
              {section === 'plan-request' &&
                'Includes your actual chapter status, backlog, capacity, mock history, and official syllabus so ChatGPT returns valid v1.0 JSON for the AI Plan Importer.'}
              {section === 'current-plan' &&
                'Export all planned tasks as schema v1.0 JSON (re-importable) or readable Markdown.'}
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button onClick={() => void handleCopy()}>
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Output
              </>
            )}
          </Button>
          <Button variant="secondary" onClick={handleDownload}>
            <Download className="h-4 w-4" />
            Download File
          </Button>
        </div>

        {section === 'plan-request' && (
          <div className="mt-2">
            <Link to="/planner/import">
              <Button fullWidth size="sm" variant="ghost">
                Already have ChatGPT&apos;s JSON? Open AI Plan Importer →
              </Button>
            </Link>
          </div>
        )}
      </Card>

      {/* Configuration for Analysis Report */}
      {section === 'analysis' && (
        <Card className="space-y-3">
          <div>
            <span className="text-xs font-semibold text-slate-300">
              Report Scope
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('complete')}
                className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                  mode === 'complete'
                    ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/12 bg-white/5 text-slate-300'
                }`}
              >
                Complete Preparation
              </button>
              <button
                type="button"
                onClick={() => setMode('latest-mock')}
                className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                  mode === 'latest-mock'
                    ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/12 bg-white/5 text-slate-300'
                }`}
              >
                Latest Mock Focus
              </button>
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-300">
              Export Format
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(
                [
                  ['markdown', 'Markdown (.md)'],
                  ['json', 'JSON'],
                  ['csv', 'CSV'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFormat(key)}
                  className={`min-h-[40px] rounded-xl border px-2 text-xs font-semibold cursor-pointer ${
                    format === key
                      ? 'border-blue-400/40 bg-blue-500/25 text-blue-200'
                      : 'border-white/12 bg-white/5 text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {format === 'csv' && (
            <div>
              <span className="text-xs font-semibold text-slate-300">
                CSV Dataset
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(
                  [
                    ['study', 'Study Sessions'],
                    ['mocks', 'Mock Tests'],
                    ['chapters', 'Chapters'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCsvTarget(key)}
                    className={`min-h-[36px] rounded-lg border px-2 text-xs font-medium cursor-pointer ${
                      csvTarget === key
                        ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/12 bg-white/5 text-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {format !== 'csv' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="From Date (Optional)"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <Input
                label="To Date (Optional)"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          )}
        </Card>
      )}

      {/* Configuration for Current Plan */}
      {section === 'current-plan' && (
        <Card className="space-y-2">
          <span className="text-xs font-semibold text-slate-300">
            Plan Export Format
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPlanFormat('json')}
              className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                planFormat === 'json'
                  ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                  : 'border-white/12 bg-white/5 text-slate-300'
              }`}
            >
              Schema v1.0 JSON
            </button>
            <button
              type="button"
              onClick={() => setPlanFormat('markdown')}
              className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold cursor-pointer ${
                planFormat === 'markdown'
                  ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                  : 'border-white/12 bg-white/5 text-slate-300'
              }`}
            >
              Markdown (.md)
            </button>
          </div>
        </Card>
      )}

      {/* Preview */}
      <Card>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Output Preview
          </h2>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {reportContent.length} chars
          </span>
        </div>
        <pre className="max-h-80 overflow-auto rounded-xl border border-white/10 bg-slate-950/70 p-3 text-[11px] leading-relaxed text-slate-200 whitespace-pre-wrap">
          {reportContent}
        </pre>
      </Card>
    </div>
  );
}
