import {
  BookOpen,
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import {
  createStudySessionRecord,
  deleteStudySessionRecord,
  toggleStudySessionCompleted,
  updateStudySessionRecord,
  useChapters,
  useStudySessions,
} from '../../hooks/useDatabase';
import { SUBJECTS, type StudySession, type Subject } from '../../types';
import { formatDisplayDate } from '../../utils/date';
import { formatDuration } from '../../utils/format';
import { StudySessionForm } from './StudySessionForm';

export function StudyTrackerPage() {
  const chapters = useChapters();
  const sessions = useStudySessions();

  const [subjectFilter, setSubjectFilter] = useState<'ALL' | Subject>('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudySession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudySession | null>(null);

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      if (subjectFilter !== 'ALL' && s.subject !== subjectFilter) return false;
      if (dateFilter && s.date !== dateFilter) return false;
      return true;
    });
  }, [sessions, subjectFilter, dateFilter]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, StudySession[]>();
    for (const s of filtered) {
      const list = map.get(s.date) ?? [];
      list.push(s);
      map.set(s.date, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const totalMinutes = filtered.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalPyqs = filtered.reduce((sum, s) => sum + s.pyqsAttempted, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-50">
            Daily Study Tracker
          </h1>
          <p className="text-xs text-slate-400">
            {filtered.length} session(s) · {formatDuration(totalMinutes)} ·{' '}
            {totalPyqs} PYQs
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Session
        </Button>
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', ...SUBJECTS] as const).map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSubjectFilter(subj)}
                className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  subjectFilter === subj
                    ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="min-h-[36px] rounded-lg border border-white/12 bg-slate-950/70 px-2.5 text-xs text-slate-200"
            />
            {dateFilter && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setDateFilter('')}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Date-wise History */}
      {groupedByDate.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No study sessions found"
          description="Plan today's targets or log completed lectures, PYQs, and revisions."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add First Session
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([date, items]) => {
            const dayMins = items.reduce((s, x) => s + x.durationMinutes, 0);
            const dayDone = items.filter((x) => x.completed).length;
            return (
              <section key={date} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {formatDisplayDate(date)}
                  </h2>
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                    {dayDone}/{items.length} done · {formatDuration(dayMins)}
                  </span>
                </div>

                <div className="space-y-2">
                  {items.map((session) => (
                    <Card key={session.id} padding="sm" interactive>
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void toggleStudySessionCompleted(session.id)
                          }
                          className="flex min-h-[40px] flex-1 items-start gap-2.5 text-left cursor-pointer"
                          aria-label={`Toggle completion for ${session.chapterName}`}
                        >
                          {session.completed ? (
                            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                          ) : (
                            <Circle className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge tone="blue">{session.subject}</Badge>
                              <Badge tone={session.completed ? 'green' : 'amber'}>
                                {session.completed ? 'Completed' : 'Pending'}
                              </Badge>
                            </div>
                            <h3 className="mt-1 text-sm font-semibold text-slate-100">
                              {session.chapterName}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                              {formatDuration(session.durationMinutes)} ·{' '}
                              Lectures: {session.lecturesCompleted} · PYQs:{' '}
                              {session.pyqsAttempted} ({session.pyqsCorrect}✓ /{' '}
                              {session.pyqsIncorrect}✗) · Revisions:{' '}
                              {session.revisionSessions}
                            </p>
                            {session.notes && (
                              <p className="mt-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300">
                                {session.notes}
                              </p>
                            )}
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            aria-label="Edit study session"
                            onClick={() => {
                              setEditing(session);
                              setModalOpen(true);
                            }}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete study session"
                            onClick={() => setDeleteTarget(session)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Edit Study Session' : 'Log Study Session'}
        subtitle="Record lectures, PYQs, revisions, or plan a pending target."
      >
        <StudySessionForm
          chapters={chapters}
          initial={editing}
          onCancel={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          onSubmit={async (values) => {
            if (editing) {
              await updateStudySessionRecord(editing.id, values);
            } else {
              await createStudySessionRecord(values, true);
            }
            setModalOpen(false);
            setEditing(null);
          }}
        />
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete Study Session?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.chapterName}" (${formatDisplayDate(deleteTarget.date)}) from your study history?`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteStudySessionRecord(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
