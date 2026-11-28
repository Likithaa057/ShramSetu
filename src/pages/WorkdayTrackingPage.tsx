import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CalendarCheck2, CheckCircle2, Mic, MicOff } from 'lucide-react';
import { formatRupees } from '../i18n/translations';
import { api } from '../services/api';
import {
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  requestMicrophonePermission,
  speakAloud,
  type SpeechRecognitionInstance,
} from '../services/speech';
import type { AppPage, JobSummary, LanguageCode, Workday } from '../types/shramsetu';

interface WorkdayTrackingPageProps {
  jobs: JobSummary[];
  language: LanguageCode;
  muted: boolean;
  onSaved: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
}

export function WorkdayTrackingPage({
  jobs,
  language,
  muted,
  onSaved,
  onNavigate,
}: WorkdayTrackingPageProps) {
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<number>(jobs[0]?.job.id || 0);
  const [completedDays, setCompletedDays] = useState('1');
  const [workDate, setWorkDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [confirmExceedDuration, setConfirmExceedDuration] = useState(false);

  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<Workday[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedJobId && jobs.length > 0) {
      setSelectedJobId(jobs[0].job.id);
    }
  }, [jobs, selectedJobId]);

  useEffect(() => {
    if (!selectedJobId) return;
    api.getWorkdays(selectedJobId).then(setHistory).catch(() => setHistory([]));
  }, [selectedJobId]);

  const selectedJob = jobs.find((j) => j.job.id === selectedJobId);
  const daysNum = Number(completedDays);
  const validDays = Number.isInteger(daysNum) && daysNum > 0;
  const projectedTotalDays = (selectedJob?.totalCompletedDays || 0) + (validDays ? daysNum : 0);
  const exceedsDuration = Boolean(
    selectedJob?.job.expectedDuration && projectedTotalDays > selectedJob.job.expectedDuration
  );

  async function handleVoiceCapture() {
    setError(null);
    setVoiceMessage(null);
    if (!isSpeechRecognitionSupported()) {
      setVoiceMessage('Browser voice recognition is unavailable. Please enter days manually.');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const perm = await requestMicrophonePermission();
    if (!perm.granted) {
      setVoiceMessage(perm.message || 'Microphone access denied.');
      return;
    }
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = language;
    rec.interimResults = false;
    recognitionRef.current = rec;
    setListening(true);

    let text = '';
    rec.onresult = (ev) => {
      text = ev.results[0]?.[0]?.transcript || '';
    };
    rec.onerror = (ev) => {
      setListening(false);
      setVoiceMessage(`Voice input error (${ev.error}). Enter days below.`);
    };
    rec.onend = async () => {
      setListening(false);
      if (!text.trim()) return;
      setVoiceMessage(`Heard: "${text}"`);
      try {
        const parsed = await api.parseSpeech({ text, language, mode: 'WORKDAY' });
        if (parsed.completedDays) {
          setCompletedDays(String(parsed.completedDays));
          setConfirmExceedDuration(false);
        } else {
          setVoiceMessage(`Heard "${text}", but could not detect the number of days. Please type it.`);
        }
      } catch {
        // Ignore
      }
    };
    rec.start();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!selectedJob) {
      setError('Please record a job first before logging workdays.');
      return;
    }
    if (!validDays) {
      setError('Completed workdays must be a whole number greater than 0.');
      return;
    }
    if (exceedsDuration && !confirmExceedDuration) {
      setError(
        `This brings total completed days to ${projectedTotalDays}, exceeding the agreed duration of ${selectedJob.job.expectedDuration} days. Please tick the confirmation checkbox below.`
      );
      return;
    }

    setSaving(true);
    try {
      await api.recordWorkday({
        jobId: selectedJob.job.id,
        completedDays: daysNum,
        workDate,
        notes: notes.trim() || undefined,
        confirmExceedDuration,
      });
      await onSaved();
      const updated = await api.getWorkdays(selectedJob.job.id);
      setHistory(updated);
      const newTotalEarnings = projectedTotalDays * selectedJob.job.dailyWage;
      const msg = `Saved ${daysNum} completed workday${daysNum > 1 ? 's' : ''}. Your expected earnings for ${
        selectedJob.job.jobTitle
      } are now ${Math.round(newTotalEarnings)} rupees.`;
      setSuccess(msg);
      setNotes('');
      setConfirmExceedDuration(false);
      speakAloud(msg, language, muted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save workdays.');
    } finally {
      setSaving(false);
    }
  }

  if (jobs.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8 text-center">
          <CalendarCheck2 className="mx-auto h-10 w-10 text-[#14532D]" />
          <h1 className="mt-3 font-display text-2xl font-bold text-[#18211C]">Record Workdays</h1>
          <p className="mt-2 text-sm text-[#47554C]">
            You need to record a job agreement first before logging completed workdays.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('new-job')}
            className="mt-5 min-h-[48px] rounded-xl bg-[#C2410C] px-6 py-3 text-sm font-semibold text-white cursor-pointer"
          >
            Record Your First Job
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 pb-24 md:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EFECE6]">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#18211C]">Workday Tracking</h1>
            <p className="mt-1 text-sm text-[#47554C]">
              Say &ldquo;I completed 5 working days&rdquo; or enter the days below.
            </p>
          </div>
          <button
            type="button"
            onClick={handleVoiceCapture}
            className={`min-h-[46px] inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white cursor-pointer ${
              listening ? 'bg-[#DC2626]' : 'bg-[#C2410C] hover:bg-[#9A3412]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <span>{listening ? 'Listening...' : 'Speak Workdays'}</span>
          </button>
        </div>

        {voiceMessage && (
          <div className="mt-4 rounded-xl bg-[#F7F6F2] p-3.5 text-sm text-[#47554C]">{voiceMessage}</div>
        )}
        {error && (
          <div role="alert" className="mt-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] p-4 flex items-center gap-2.5 text-sm text-[#14532D]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span className="font-semibold">{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold text-[#18211C]">Select Job *</label>
            <select
              value={selectedJobId}
              onChange={(e) => {
                setSelectedJobId(Number(e.target.value));
                setConfirmExceedDuration(false);
              }}
              className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#D8D4CB] bg-white px-3.5 py-2.5 text-base"
            >
              {jobs.map((j) => (
                <option key={j.job.id} value={j.job.id}>
                  {j.job.jobTitle} — {formatRupees(j.job.dailyWage)}/day ({j.totalCompletedDays} days logged)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#18211C]">
                Completed Workdays to Add *
              </label>
              <input
                type="number"
                min={1}
                max={365}
                required
                value={completedDays}
                onChange={(e) => {
                  setCompletedDays(e.target.value);
                  setConfirmExceedDuration(false);
                }}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base tabular-nums"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#18211C]">Date *</label>
              <input
                type="date"
                required
                value={workDate}
                onChange={(e) => setWorkDate(e.target.value)}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#18211C]">Work Note (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Ground floor plumbing completed"
              className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
            />
          </div>

          {selectedJob && validDays && (
            <div className="rounded-xl bg-[#F7F6F2] p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5A675F]">Job Name</span>
                <span className="font-semibold text-[#18211C]">{selectedJob.job.jobTitle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5A675F]">Total Completed Workdays (After Saving)</span>
                <span className="font-semibold tabular-nums">
                  {projectedTotalDays}
                  {selectedJob.job.expectedDuration ? ` / ${selectedJob.job.expectedDuration} agreed` : ' days'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5A675F]">Daily Wage</span>
                <span className="font-semibold tabular-nums">{formatRupees(selectedJob.job.dailyWage)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E5E2DC]">
                <span className="font-semibold text-[#18211C]">Updated Expected Earnings</span>
                <span className="font-bold text-[#14532D] tabular-nums">
                  {formatRupees(projectedTotalDays * selectedJob.job.dailyWage)}
                </span>
              </div>
            </div>
          )}

          {exceedsDuration && selectedJob && (
            <label className="flex items-start gap-3 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] p-4 text-sm text-[#9A3412] cursor-pointer">
              <input
                type="checkbox"
                checked={confirmExceedDuration}
                onChange={(e) => setConfirmExceedDuration(e.target.checked)}
                className="mt-1 h-4 w-4"
              />
              <span>
                Total completed days ({projectedTotalDays}) will exceed the agreed duration ({selectedJob.job.expectedDuration} days). Tick to confirm you worked extra days.
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-xl bg-[#14532D] px-6 py-3 text-base font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving Workdays...' : 'Confirm & Save Workdays'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 rounded-2xl border border-[#E5E2DC] bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#18211C] pb-3 border-b border-[#EFECE6]">
          Workday Log for Selected Job
        </h2>
        {history.length === 0 ? (
          <p className="py-8 text-sm text-[#5A675F]">No workdays recorded for this job yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#EFECE6]">
            {history.map((w) => (
              <li key={w.id} className="py-3.5 flex items-start justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-[#18211C] tabular-nums">
                    {w.completedDays} workday{w.completedDays > 1 ? 's' : ''}
                  </p>
                  {w.notes && <p className="text-xs text-[#47554C] mt-0.5">{w.notes}</p>}
                </div>
                <span className="text-xs text-[#5A675F] tabular-nums">{w.workDate}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
