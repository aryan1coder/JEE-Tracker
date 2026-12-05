import { Download, RotateCcw, Save, ShieldCheck, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import {
  updateProfileRecord,
  useChapters,
  useProfile,
} from '../../hooks/useDatabase';
import { auditAndReconcileChapters } from '../../services/syllabusIntegrity';
import {
  BACKUP_SCHEMA_VERSION,
  createBackupPayload,
  parseAndValidateBackup,
  resetAllDatabaseData,
  restoreBackupToDatabase,
} from '../../services/backup';
import {
  SUBJECTS,
  SUBJECT_LEVELS,
  type BackupPayload,
  type Subject,
  type SubjectLevel,
} from '../../types';
import { getTodayIsoDate } from '../../utils/date';
import { downloadTextFile } from '../../utils/download';

export function SettingsPage() {
  const profile = useProfile();
  const chapters = useChapters();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const integrity = auditAndReconcileChapters(chapters);

  const [name, setName] = useState(profile.name);
  const [targetAttempt, setTargetAttempt] = useState(profile.targetAttempt);
  const [targetScore, setTargetScore] = useState(String(profile.targetScore));
  const [prepStartDate, setPrepStartDate] = useState(profile.prepStartDate);
  const [prepEndDate, setPrepEndDate] = useState(profile.prepEndDate);
  const [examDate, setExamDate] = useState(profile.examDate ?? '');
  const [dailyCapacityMinutes, setDailyCapacityMinutes] = useState(
    String(profile.dailyCapacityMinutes ?? 360),
  );
  const [lectureThreshold, setLectureThreshold] = useState(
    String(profile.lectureCompletionThreshold ?? 90),
  );
  const [subjectLevels, setSubjectLevels] = useState(profile.subjectLevels);

  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [pendingRestore, setPendingRestore] = useState<BackupPayload | null>(
    null,
  );
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setTargetAttempt(profile.targetAttempt);
    setTargetScore(String(profile.targetScore));
    setPrepStartDate(profile.prepStartDate);
    setPrepEndDate(profile.prepEndDate);
    setExamDate(profile.examDate ?? '');
    setDailyCapacityMinutes(String(profile.dailyCapacityMinutes ?? 360));
    setLectureThreshold(String(profile.lectureCompletionThreshold ?? 90));
    setSubjectLevels(profile.subjectLevels);
  }, [profile]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileMessage(null);
    try {
      await updateProfileRecord({
        ...profile,
        name,
        targetAttempt,
        targetScore: Number(targetScore) || 160,
        prepStartDate,
        prepEndDate,
        examDate: examDate.trim() ? examDate : null,
        dailyCapacityMinutes: Number(dailyCapacityMinutes) || 360,
        lectureCompletionThreshold: Number(lectureThreshold) || 90,
        subjectLevels,
      });
      setProfileMessage('Preparation profile saved.');
    } catch (err: unknown) {
      setProfileError(
        err instanceof Error ? err.message : 'Failed to save profile',
      );
    }
  };

  const handleExportBackup = async () => {
    setBackupError(null);
    setBackupStatus(null);
    try {
      const payload = await createBackupPayload();
      const json = JSON.stringify(payload, null, 2);
      downloadTextFile(
        `jee-command-center-backup-${getTodayIsoDate()}.json`,
        json,
        'application/json;charset=utf-8',
      );
      await updateProfileRecord({
        ...profile,
        lastBackupAt: new Date().toISOString(),
      });
      setBackupStatus(
        `Backup exported (v${BACKUP_SCHEMA_VERSION}: ${payload.chapters.length} chapters, ${payload.studySessions.length} sessions, ${payload.mockTests.length} mocks, ${payload.plannedTasks?.length ?? 0} planned tasks, ${payload.lectures?.length ?? 0} lectures).`,
      );
    } catch (err: unknown) {
      setBackupError(
        err instanceof Error ? err.message : 'Failed to export backup.',
      );
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setBackupError(null);
    setBackupStatus(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseAndValidateBackup(text);
      if (!parsed.ok) {
        setBackupError(parsed.error);
        return;
      }
      setPendingRestore(parsed.payload);
    } catch {
      setBackupError('Could not read the selected file.');
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-slate-50">
          Settings &amp; Backup
        </h1>
        <p className="text-xs text-slate-400">
          Configure your sprint target and manage local IndexedDB backups.
        </p>
      </div>

      {/* Preparation Profile */}
      <Card>
        <h2 className="text-sm font-bold text-slate-100">
          Preparation Configuration
        </h2>
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="mt-3 space-y-3"
        >
          {profileError && (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
              {profileError}
            </div>
          )}
          {profileMessage && (
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">
              {profileMessage}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Student Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Target Attempt"
              value={targetAttempt}
              onChange={(e) => setTargetAttempt(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Target Score"
              type="number"
              min={1}
              max={profile.maxScore}
              value={targetScore}
              onChange={(e) => setTargetScore(e.target.value)}
            />
            <Input
              label="Sprint Start"
              type="date"
              value={prepStartDate}
              onChange={(e) => setPrepStartDate(e.target.value)}
            />
            <Input
              label="Sprint End"
              type="date"
              value={prepEndDate}
              onChange={(e) => setPrepEndDate(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Confirmed Exam Date (Optional)"
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              hint="Leave blank until NTA confirms your shift date."
            />
            <Input
              label="Daily Study Capacity (minutes)"
              type="number"
              min={60}
              max={960}
              value={dailyCapacityMinutes}
              onChange={(e) => setDailyCapacityMinutes(e.target.value)}
              hint="Used for planner overload warnings (e.g. 360 = 6h)."
            />
          </div>

          <Input
            label="Lecture Auto-Complete Threshold (%)"
            type="number"
            min={50}
            max={100}
            value={lectureThreshold}
            onChange={(e) => setLectureThreshold(e.target.value)}
            hint="Default 90%. Automatically marks a lecture COMPLETED when watched % reaches this threshold."
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SUBJECTS.map((subj: Subject) => (
              <Select
                key={subj}
                label={`${subj} Level`}
                value={subjectLevels[subj]}
                onChange={(e) =>
                  setSubjectLevels((prev) => ({
                    ...prev,
                    [subj]: e.target.value as SubjectLevel,
                  }))
                }
              >
                {SUBJECT_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </Select>
            ))}
          </div>

          <Button type="submit" size="sm">
            <Save className="h-4 w-4" />
            Save Configuration
          </Button>
        </form>
      </Card>

      {/* Backup & Restore */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-100">
            Backup &amp; Restore
          </h2>
          <Badge tone="neutral">Schema v{BACKUP_SCHEMA_VERSION}</Badge>
        </div>

        <div
          className={`rounded-xl border px-3 py-2 text-xs ${
            profile.lastBackupAt
              ? 'border-white/12 bg-white/5 text-slate-300'
              : 'border-amber-400/35 bg-amber-500/15 text-amber-200'
          }`}
        >
          {profile.lastBackupAt
            ? `Last local backup exported: ${profile.lastBackupAt.slice(0, 10)}. Keep regular backups before clearing browser data.`
            : 'Backup Reminder: You have not exported a JSON backup yet. Export one regularly to protect your local IndexedDB data.'}
        </div>

        {backupError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-300"
          >
            {backupError}
          </div>
        )}
        {backupStatus && (
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-300">
            {backupStatus}
          </div>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button variant="secondary" onClick={() => void handleExportBackup()}>
            <Download className="h-4 w-4" />
            Export Full JSON Backup
          </Button>
          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            Import Backup JSON
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
            aria-label="Select backup JSON file"
          />
        </div>

        <div className="border-t border-white/10 pt-3">
          <Button
            variant="danger"
            size="sm"
            onClick={() => setConfirmResetOpen(true)}
          >
            <RotateCcw className="h-4 w-4" />
            Reset All App Data
          </Button>
        </div>
      </Card>

      {/* Syllabus Data Integrity Audit */}
      <Card className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-slate-100">
              Syllabus Data Integrity
            </h2>
          </div>
          <Badge tone={integrity.report.consistent ? 'green' : 'amber'}>
            {integrity.report.consistent ? 'Consistent' : 'Needs Reconciliation'}
          </Badge>
        </div>
        <p className="text-xs text-slate-400">
          Canonical JEE Main Paper 1 syllabus: {integrity.report.canonicalTotal}{' '}
          units · Database records: {integrity.report.databaseTotal}
        </p>
        <div className="glass-subtle grid grid-cols-3 gap-2 rounded-xl p-2.5 text-center text-xs tabular-nums">
          {integrity.report.subjectBreakdown.map((sb) => (
            <div key={sb.subject}>
              <div className="text-[10px] font-semibold text-slate-400">
                {sb.subject}
              </div>
              <div className="font-bold text-slate-100">
                {sb.officialInDbCount}/{sb.canonicalCount}
              </div>
              {sb.outsideSyllabusCount > 0 && (
                <div className="text-[10px] text-amber-300">
                  +{sb.outsideSyllabusCount} preserved
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <ConfirmDialog
        open={pendingRestore !== null}
        onClose={() => setPendingRestore(null)}
        title="Overwrite Local Data with Backup?"
        description={
          pendingRestore
            ? `This will replace all current data with the backup exported on ${pendingRestore.exportedAt.slice(0, 10)} (${pendingRestore.chapters.length} chapters, ${pendingRestore.studySessions.length} sessions, ${pendingRestore.mockTests.length} mocks).`
            : ''
        }
        confirmLabel="Restore Backup"
        onConfirm={async () => {
          if (pendingRestore) {
            await restoreBackupToDatabase(pendingRestore);
            setBackupStatus('Backup restored successfully.');
            setPendingRestore(null);
          }
        }}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset All Data?"
        description="This permanently deletes all recorded study sessions, mock tests, and chapter progress, and restores the default JEE 2027 configuration."
        confirmLabel="Reset Everything"
        onConfirm={async () => {
          await resetAllDatabaseData();
          setBackupStatus('Application data reset to defaults.');
          setConfirmResetOpen(false);
        }}
      />
    </div>
  );
}
