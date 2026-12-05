import { ClipboardCheck, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { StatCard } from '../../components/ui/StatCard';
import {
  createMockTestRecord,
  deleteMockTestRecord,
  updateMockTestRecord,
  useMockTests,
  useProfile,
} from '../../hooks/useDatabase';
import { calculateMockSummary } from '../../services/mockCalculations';
import type { MockTest } from '../../types';
import { MockTestCard } from './MockTestCard';
import { MockTestForm } from './MockTestForm';

export function MockTestsPage() {
  const profile = useProfile();
  const mocks = useMockTests();
  const summary = calculateMockSummary(mocks);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<MockTest | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MockTest | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Mock Test Analyzer
          </h1>
          <p className="text-xs text-slate-500">
            Track scores, negative marks, accuracy, and mistake patterns
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Mock
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <StatCard
          label="Highest"
          value={
            summary.highestScore !== null ? summary.highestScore : '—'
          }
          sublabel={`Target ${profile.targetScore}`}
        />
        <StatCard
          label="Average"
          value={
            summary.averageScore !== null ? summary.averageScore : '—'
          }
          sublabel={`${summary.count} test(s)`}
        />
        <StatCard
          label="Avg Accuracy"
          value={
            summary.averageAccuracy !== null
              ? `${summary.averageAccuracy}%`
              : '—'
          }
          sublabel="Measured"
        />
      </div>

      {mocks.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" />}
          title="No mock tests recorded yet"
          description="Log your full-syllabus or part-syllabus mock tests to calculate accuracy, negative marks, and score progression."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Record First Mock
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {mocks.map((mock) => (
            <MockTestCard
              key={mock.id}
              mock={mock}
              maxScore={profile.maxScore}
              onEdit={(m) => {
                setEditing(m);
                setModalOpen(true);
              }}
              onDelete={(m) => setDeleteTarget(m)}
            />
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? 'Edit Mock Test' : 'Record Mock Test'}
        subtitle="Marks must match subject sum and marking scheme."
      >
        <MockTestForm
          defaultScheme={profile.defaultMarkingScheme}
          initial={editing}
          onCancel={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          onSubmit={async (values) => {
            if (editing) {
              await updateMockTestRecord(editing.id, values);
            } else {
              await createMockTestRecord(values);
            }
            setModalOpen(false);
            setEditing(null);
          }}
        />
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete Mock Test?"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.name}" (${deleteTarget.totalMarks} marks)? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleteTarget) {
            await deleteMockTestRecord(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
