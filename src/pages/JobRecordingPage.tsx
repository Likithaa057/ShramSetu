import { useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Mic, MicOff } from 'lucide-react';
import { TermWarningsPanel } from '../components/TermWarningsPanel';
import { formatRupees } from '../i18n/translations';
import { api } from '../services/api';
import {
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  requestMicrophonePermission,
  speakAloud,
  type SpeechRecognitionInstance,
} from '../services/speech';
import type { AppPage, LanguageCode, TermWarning, Worker } from '../types/shramsetu';

interface JobRecordingPageProps {
  worker: Worker;
  language: LanguageCode;
  muted: boolean;
  onSaved: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
}

export function JobRecordingPage({
  worker,
  language,
  muted,
  onSaved,
  onNavigate,
}: JobRecordingPageProps) {
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);

  const [jobTitle, setJobTitle] = useState(`${worker.workType} Work`);
  const [employerName, setEmployerName] = useState('');
  const [dailyWage, setDailyWage] = useState(String(worker.dailyWage));
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedDuration, setExpectedDuration] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');

  const [showSummary, setShowSummary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Live term explanation preview
  const liveWarnings: TermWarning[] = [];
  if (!Number(dailyWage) || Number(dailyWage) <= 0) {
    liveWarnings.push({
      code: 'UNCLEAR_DAILY_WAGE',
      title: 'Daily wage is unclear',
      explanation: 'Enter the agreed daily wage in rupees.',
      severity: 'HIGH',
    });
  }
  if (!paymentDate && !paymentTerms.trim()) {
    liveWarnings.push({
      code: 'MISSING_PAYMENT_DATE',
      title: 'Missing payment date',
      explanation: 'Add an agreed payment date or payment terms (e.g., weekly or after completion).',
      severity: 'HIGH',
    });
  }
  if (!workingHours.trim()) {
    liveWarnings.push({
      code: 'MISSING_WORKING_HOURS',
      title: 'Missing working hours',
      explanation: 'Record your daily work hours (e.g., 9 AM to 6 PM) to prevent confusion.',
      severity: 'MEDIUM',
    });
  }
  if (!responsibilities.trim()) {
    liveWarnings.push({
      code: 'UNCLEAR_RESPONSIBILITIES',
      title: 'Unclear job responsibilities',
      explanation: 'Write the main tasks agreed with the employer.',
      severity: 'MEDIUM',
    });
  }
  if (!employerName.trim() || !expectedDuration) {
    liveWarnings.push({
      code: 'INCOMPLETE_EMPLOYMENT_INFO',
      title: 'Incomplete employment details',
      explanation: 'Employer name or expected work duration is currently empty.',
      severity: 'LOW',
    });
  }

  async function handleVoiceFill() {
    setError(null);
    setVoiceNote(null);

    if (!isSpeechRecognitionSupported()) {
      setVoiceNote(
        'Voice input is not supported in this browser. Please fill the fields manually or use Chrome/Edge.'
      );
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const perm = await requestMicrophonePermission();
    if (!perm.granted) {
      setVoiceNote(perm.message || 'Microphone access denied.');
      return;
    }

    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = language;
    rec.interimResults = false;
    recognitionRef.current = rec;
    setListening(true);

    let captured = '';
    rec.onresult = (ev) => {
      captured = ev.results[0]?.[0]?.transcript || '';
    };
    rec.onerror = (ev) => {
      setListening(false);
      setVoiceNote(`Voice capture issue (${ev.error}). Please enter details manually.`);
    };
    rec.onend = async () => {
      setListening(false);
      if (!captured.trim()) return;
      setVoiceNote(`Heard: "${captured}"`);
      try {
        const parsed = await api.parseSpeech({ text: captured, language, mode: 'JOB' });
        if (parsed.jobTitle) setJobTitle(parsed.jobTitle);
        if (parsed.dailyWage) setDailyWage(String(parsed.dailyWage));
        if (parsed.durationDays) setExpectedDuration(String(parsed.durationDays));
        if (parsed.employerName) setEmployerName(parsed.employerName);
        if (parsed.workingHours) setWorkingHours(parsed.workingHours);
        if (parsed.paymentTerms) setPaymentTerms(parsed.paymentTerms);
        if (parsed.paymentDate) setPaymentDate(parsed.paymentDate);
        if (parsed.responsibilities) setResponsibilities(parsed.responsibilities);
      } catch {
        // Leave manual fields untouched
      }
    };
    rec.start();
  }

  function handleReview(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (jobTitle.trim().length < 2) {
      setError('Please enter a valid job title.');
      return;
    }
    const wageNum = Number(dailyWage);
    if (!Number.isFinite(wageNum) || wageNum < 50 || wageNum > 100000) {
      setError('Daily wage must be between ₹50 and ₹1,00,000.');
      return;
    }
    setShowSummary(true);
  }

  async function handleConfirmSave() {
    setError(null);
    setSaving(true);
    try {
      await api.createJob({
        workerId: worker.id,
        employerName: employerName.trim() || undefined,
        jobTitle: jobTitle.trim(),
        dailyWage: Number(dailyWage),
        startDate: startDate || undefined,
        expectedDuration: expectedDuration ? Number(expectedDuration) : null,
        workingHours: workingHours.trim() || undefined,
        responsibilities: responsibilities.trim() || undefined,
        paymentDate: paymentDate || undefined,
        paymentTerms: paymentTerms.trim() || undefined,
      });
      await onSaved();
      const msg = 'Your job details have been recorded successfully.';
      setSuccess(msg);
      setShowSummary(false);
      speakAloud(msg, language, muted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save job.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 pb-24 md:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EFECE6]">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#18211C]">Record a New Job</h1>
            <p className="mt-1 text-sm text-[#47554C]">
              Fill by voice or type manually. Review the summary before saving.
            </p>
          </div>

          <button
            type="button"
            onClick={handleVoiceFill}
            className={`min-h-[46px] inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white cursor-pointer ${
              listening ? 'bg-[#DC2626]' : 'bg-[#C2410C] hover:bg-[#9A3412]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <span>{listening ? 'Stop Listening' : 'Fill by Voice'}</span>
          </button>
        </div>

        {voiceNote && (
          <div className="mt-4 rounded-xl bg-[#F7F6F2] p-3.5 text-sm text-[#47554C]">{voiceNote}</div>
        )}

        {error && (
          <div role="alert" className="mt-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-4 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#14532D]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span className="font-semibold">{success}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="min-h-[38px] rounded-lg bg-[#14532D] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Go to Dashboard
            </button>
          </div>
        )}

        {showSummary ? (
          <div className="mt-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-[#18211C]">
              Review Job Agreement Summary
            </h2>
            <div className="rounded-xl bg-[#F7F6F2] p-5 space-y-2.5 text-sm">
              <p>
                <span className="text-[#5A675F]">Job Title:</span>{' '}
                <span className="font-semibold text-[#18211C]">{jobTitle}</span>
              </p>
              <p>
                <span className="text-[#5A675F]">Employer / Contractor:</span>{' '}
                <span className="font-semibold">{employerName || 'Not specified'}</span>
              </p>
              <p>
                <span className="text-[#5A675F]">Daily Wage:</span>{' '}
                <span className="font-semibold tabular-nums">{formatRupees(Number(dailyWage))}/day</span>
              </p>
              <p>
                <span className="text-[#5A675F]">Start Date:</span>{' '}
                <span className="font-semibold">{startDate || 'Today'}</span>
              </p>
              <p>
                <span className="text-[#5A675F]">Expected Duration:</span>{' '}
                <span className="font-semibold tabular-nums">
                  {expectedDuration ? `${expectedDuration} days` : 'Not specified'}
                </span>
              </p>
              <p>
                <span className="text-[#5A675F]">Working Hours:</span>{' '}
                <span className="font-semibold">{workingHours || 'Not specified'}</span>
              </p>
              <p>
                <span className="text-[#5A675F]">Payment Date / Terms:</span>{' '}
                <span className="font-semibold">
                  {paymentDate || paymentTerms || 'Not specified'}
                </span>
              </p>
              <p>
                <span className="text-[#5A675F]">Responsibilities:</span>{' '}
                <span className="font-semibold">{responsibilities || 'Not specified'}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmSave}
                className="min-h-[48px] rounded-xl bg-[#14532D] px-6 py-3 text-base font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving Job...' : 'Confirm & Save Job'}
              </button>
              <button
                type="button"
                onClick={() => setShowSummary(false)}
                className="min-h-[48px] rounded-xl border border-[#D8D4CB] px-5 py-3 text-sm font-semibold text-[#18211C] hover:bg-[#F7F6F2] cursor-pointer"
              >
                Edit Details
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleReview} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Job Title *</label>
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Employer / Contractor Name</label>
                <input
                  type="text"
                  value={employerName}
                  onChange={(e) => setEmployerName(e.target.value)}
                  placeholder="Optional"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Daily Wage (₹) *</label>
                <input
                  type="number"
                  required
                  min={50}
                  value={dailyWage}
                  onChange={(e) => setDailyWage(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Expected Duration (Days)</label>
                <input
                  type="number"
                  min={1}
                  value={expectedDuration}
                  onChange={(e) => setExpectedDuration(e.target.value)}
                  placeholder="e.g., 10"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Working Hours</label>
                <input
                  type="text"
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  placeholder="e.g., 9 AM to 6 PM"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Agreed Payment Date</label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Payment Terms</label>
                <input
                  type="text"
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  placeholder="e.g., Weekly or after completion"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#18211C]">Job Responsibilities</label>
              <textarea
                rows={3}
                value={responsibilities}
                onChange={(e) => setResponsibilities(e.target.value)}
                placeholder="Describe the agreed tasks (e.g., main wiring, switchboards, and ceiling lights)"
                className="mt-1.5 w-full rounded-xl border border-[#D8D4CB] p-3.5 text-base"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#14532D] px-6 py-3 text-base font-semibold text-white hover:bg-[#0F3F22] cursor-pointer"
            >
              Preview Job Summary Before Saving
            </button>
          </form>
        )}
      </div>

      <div className="lg:col-span-5">
        <TermWarningsPanel warnings={liveWarnings} />
      </div>
    </div>
  );
}
