import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, IndianRupee, Mic, MicOff } from 'lucide-react';
import { formatRupees } from '../i18n/translations';
import { api } from '../services/api';
import {
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  requestMicrophonePermission,
  speakAloud,
  type SpeechRecognitionInstance,
} from '../services/speech';
import type { AppPage, JobSummary, LanguageCode, Payment } from '../types/shramsetu';

interface PaymentTrackingPageProps {
  jobs: JobSummary[];
  language: LanguageCode;
  muted: boolean;
  onSaved: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
}

export function PaymentTrackingPage({
  jobs,
  language,
  muted,
  onSaved,
  onNavigate,
}: PaymentTrackingPageProps) {
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<number>(jobs[0]?.job.id || 0);
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [notes, setNotes] = useState('');

  const [confirmStep, setConfirmStep] = useState(false);
  const [requestId, setRequestId] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<Payment[]>([]);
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
    api.getPayments(selectedJobId).then(setHistory).catch(() => setHistory([]));
  }, [selectedJobId]);

  const selectedJob = jobs.find((j) => j.job.id === selectedJobId);

  async function handleVoiceCapture() {
    setError(null);
    setVoiceMessage(null);
    if (!isSpeechRecognitionSupported()) {
      setVoiceMessage('Browser voice recognition is unavailable. Please enter payment amount manually.');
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
      setVoiceMessage(`Voice input error (${ev.error}). Enter payment details below.`);
    };
    rec.onend = async () => {
      setListening(false);
      if (!text.trim()) return;
      setVoiceMessage(`Heard: "${text}"`);
      try {
        const parsed = await api.parseSpeech({ text, language, mode: 'PAYMENT' });
        if (parsed.paymentAmount) {
          setAmount(String(parsed.paymentAmount));
          if (parsed.paymentDate) setPaymentDate(parsed.paymentDate);
        } else {
          setVoiceMessage(`Heard "${text}", but could not extract the rupee amount. Please type it.`);
        }
      } catch {
        // Ignore
      }
    };
    rec.start();
  }

  function handlePrepareConfirm(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Please enter a payment amount greater than ₹0.');
      return;
    }
    setRequestId(`pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    setConfirmStep(true);
  }

  async function handleSaveConfirmed() {
    if (!selectedJob) return;
    setError(null);
    setSaving(true);
    try {
      const amt = Number(amount);
      await api.recordPayment({
        jobId: selectedJob.job.id,
        amount: amt,
        paymentDate,
        paymentMethod,
        notes: notes.trim() || undefined,
        clientRequestId: requestId,
      });
      await onSaved();
      const updated = await api.getPayments(selectedJob.job.id);
      const summary = await api.getJobSummary(selectedJob.job.id);
      setHistory(updated);
      setConfirmStep(false);
      setAmount('');
      setNotes('');

      const msg = summary.isOverpaid
        ? `Recorded ${Math.round(amt)} rupees. You have received ${Math.round(
            summary.overpaidAmount
          )} rupees advance over completed days.`
        : `Recorded ${Math.round(amt)} rupees. Your pending payment is ${Math.round(
            summary.outstandingAmount
          )} rupees.`;
      setSuccess(msg);
      speakAloud(msg, language, muted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save payment.');
    } finally {
      setSaving(false);
    }
  }

  if (jobs.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8 text-center">
          <IndianRupee className="mx-auto h-10 w-10 text-[#C2410C]" />
          <h1 className="mt-3 font-display text-2xl font-bold text-[#18211C]">Payment Tracking</h1>
          <p className="mt-2 text-sm text-[#47554C]">
            Please record a job first so payments are tracked separately for each job.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('new-job')}
            className="mt-5 min-h-[48px] rounded-xl bg-[#C2410C] px-6 py-3 text-sm font-semibold text-white cursor-pointer"
          >
            Record a Job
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
            <h1 className="font-display text-2xl font-bold text-[#18211C]">Payment Tracking</h1>
            <p className="mt-1 text-sm text-[#47554C]">
              Say &ldquo;I received 2000 rupees today&rdquo; or enter the amount manually.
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
            <span>{listening ? 'Listening...' : 'Speak Payment'}</span>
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

        {confirmStep && selectedJob ? (
          <div className="mt-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-[#18211C]">
              Confirm Payment Amount Before Saving
            </h2>
            <div className="rounded-xl bg-[#F7F6F2] p-5 space-y-2 text-sm">
              <p>
                <span className="text-[#5A675F]">Job:</span>{' '}
                <span className="font-semibold text-[#18211C]">{selectedJob.job.jobTitle}</span>
              </p>
              <p>
                <span className="text-[#5A675F]">Amount Received:</span>{' '}
                <span className="font-bold text-[#14532D] tabular-nums">
                  {formatRupees(Number(amount))}
                </span>
              </p>
              <p>
                <span className="text-[#5A675F]">Date & Method:</span>{' '}
                <span className="font-semibold tabular-nums">
                  {paymentDate} · {paymentMethod}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveConfirmed}
                className="min-h-[48px] rounded-xl bg-[#14532D] px-6 py-3 text-base font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Recording...' : 'Confirm & Save Payment'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmStep(false)}
                className="min-h-[48px] rounded-xl border border-[#D8D4CB] px-5 py-3 text-sm font-semibold text-[#18211C] cursor-pointer"
              >
                Edit Amount
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePrepareConfirm} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#18211C]">Select Job *</label>
              <select
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(Number(e.target.value))}
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#D8D4CB] bg-white px-3.5 py-2.5 text-base"
              >
                {jobs.map((j) => (
                  <option key={j.job.id} value={j.job.id}>
                    {j.job.jobTitle} — Pending {formatRupees(j.outstandingAmount)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Amount Received (₹) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g., 2000"
                  className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Payment Date *</label>
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#D8D4CB] bg-white px-3.5 py-2 text-base"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Notes (Optional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Paid in cash after 5 days"
                  className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#14532D] px-6 py-3 text-base font-semibold text-white hover:bg-[#0F3F22] cursor-pointer"
            >
              Review Payment Before Saving
            </button>
          </form>
        )}
      </div>

      <div className="lg:col-span-5 rounded-2xl border border-[#E5E2DC] bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#18211C] pb-3 border-b border-[#EFECE6]">
          Payment History for Selected Job
        </h2>
        {history.length === 0 ? (
          <p className="py-8 text-sm text-[#5A675F]">No payments recorded for this job yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#EFECE6]">
            {history.map((p) => (
              <li key={p.id} className="py-3.5 flex items-start justify-between gap-3 text-sm">
                <div>
                  <p className="font-bold text-[#14532D] tabular-nums">{formatRupees(p.amount)}</p>
                  <p className="text-xs text-[#5A675F]">
                    {p.paymentMethod} {p.notes ? `· ${p.notes}` : ''}
                  </p>
                </div>
                <span className="text-xs text-[#5A675F] tabular-nums">{p.paymentDate}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
