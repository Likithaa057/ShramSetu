import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { formatRupees, LANGUAGES, TRANSLATIONS, WORK_CATEGORIES } from '../i18n/translations';
import { api } from '../services/api';
import {
  getSpeechRecognitionConstructor,
  isSpeechRecognitionSupported,
  requestMicrophonePermission,
  speakAloud,
  type SpeechRecognitionInstance,
} from '../services/speech';
import type { AppPage, JobSummary, LanguageCode, Worker } from '../types/shramsetu';

interface VoiceAssistantPageProps {
  worker: Worker;
  jobs: JobSummary[];
  language: LanguageCode;
  muted: boolean;
  onLanguageChange: (lang: LanguageCode) => void;
  onDataUpdated: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
}

const SAMPLE_UTTERANCES: Array<{ label: string; text: string; lang: LanguageCode }> = [
  {
    label: 'New Job (English)',
    text: 'I am working as an electrician for 10 days. My daily wage is 800 rupees. Payment will be made after the work is completed.',
    lang: 'en-IN',
  },
  {
    label: 'Completed Workdays',
    text: 'I completed 5 working days.',
    lang: 'en-IN',
  },
  {
    label: 'Payment Received',
    text: 'I received 2000 rupees today.',
    lang: 'en-IN',
  },
  {
    label: 'New Job (Hindi)',
    text: 'मैं पेंटर का काम 7 दिन कर रहा हूं, मजदूरी 750 रुपये है।',
    lang: 'hi-IN',
  },
];

export function VoiceAssistantPage({
  worker,
  jobs,
  language,
  muted,
  onLanguageChange,
  onDataUpdated,
  onNavigate,
}: VoiceAssistantPageProps) {
  const t = TRANSLATIONS[language];
  const speechSupported = isSpeechRecognitionSupported();
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [speechStatus, setSpeechStatus] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  // Extracted editable state (requires explicit worker confirmation before saving!)
  const [intent, setIntent] = useState<'JOB' | 'WORKDAY' | 'PAYMENT' | null>(null);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [parserNote, setParserNote] = useState<string | null>(null);

  // Job fields
  const [jobTitle, setJobTitle] = useState('');
  const [workType, setWorkType] = useState(worker.workType);
  const [employerName, setEmployerName] = useState('');
  const [dailyWage, setDailyWage] = useState('');
  const [expectedDuration, setExpectedDuration] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [responsibilities, setResponsibilities] = useState('');

  // Workday / Payment fields
  const [selectedJobId, setSelectedJobId] = useState<number>(jobs[0]?.job.id || 0);
  const [completedDays, setCompletedDays] = useState('');
  const [confirmExceedDuration, setConfirmExceedDuration] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedJobId && jobs.length > 0) {
      setSelectedJobId(jobs[0].job.id);
    }
  }, [jobs, selectedJobId]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  async function analyzeText(textToParse: string) {
    setSaveError(null);
    setSaveSuccess(null);
    if (!textToParse.trim()) {
      setSpeechError('Please speak or enter a sentence first.');
      return;
    }

    try {
      const parsed = await api.parseSpeech({
        text: textToParse,
        language,
        mode: 'AUTO',
      });

      setIntent(parsed.intent);
      setMissingFields(parsed.missingFields);
      setParserNote(parsed.parserNote);

      if (parsed.intent === 'JOB') {
        setWorkType(parsed.workType || '');
        setJobTitle(parsed.jobTitle || '');
        setDailyWage(parsed.dailyWage ? String(parsed.dailyWage) : '');
        setExpectedDuration(parsed.durationDays ? String(parsed.durationDays) : '');
        setPaymentTerms(parsed.paymentTerms || '');
        setPaymentDate(parsed.paymentDate || '');
        setEmployerName(parsed.employerName || '');
        setWorkingHours(parsed.workingHours || '');
        setResponsibilities(parsed.responsibilities || '');
      } else if (parsed.intent === 'WORKDAY') {
        setCompletedDays(parsed.completedDays ? String(parsed.completedDays) : '');
        setConfirmExceedDuration(false);
      } else if (parsed.intent === 'PAYMENT') {
        setPaymentAmount(parsed.paymentAmount ? String(parsed.paymentAmount) : '');
        if (parsed.paymentDate) setEntryDate(parsed.paymentDate);
      }
    } catch (err) {
      setSpeechError(err instanceof Error ? err.message : 'Unable to parse speech input.');
    }
  }

  async function handleStartListening() {
    setSpeechError(null);
    setSaveSuccess(null);

    if (!speechSupported) {
      setSpeechError(
        'Your current browser does not support Web Speech API voice recognition. Chrome or Edge on Android/Desktop is recommended. You can still type or tap a sample phrase below.'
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
      setSpeechError(perm.message || 'Microphone permission is required.');
      return;
    }

    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) return;

    const recognition = new Ctor();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    let finalTranscript = '';
    setListening(true);
    setSpeechStatus(`Listening in ${language}...`);

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += `${chunk} `;
        } else {
          interim += chunk;
        }
      }
      const combined = (finalTranscript + interim).trim();
      setTranscript(combined);
    };

    recognition.onerror = (ev) => {
      setListening(false);
      setSpeechStatus(null);
      if (ev.error === 'language-not-supported') {
        setSpeechError(
          `Your browser does not support speech recognition for ${language}. Please switch to English (en-IN) or type your details below.`
        );
      } else if (ev.error === 'not-allowed') {
        setSpeechError(
          'Microphone access was blocked. Please allow microphone access in your browser address bar.'
        );
      } else if (ev.error === 'no-speech') {
        setSpeechError('No speech was heard. Tap the microphone and speak clearly near your phone.');
      } else {
        setSpeechError(`Speech recognition stopped (${ev.error}). You can type or retry.`);
      }
    };

    recognition.onend = () => {
      setListening(false);
      setSpeechStatus(null);
      const textToUse = finalTranscript.trim() || transcript.trim();
      if (textToUse) {
        analyzeText(textToUse);
      }
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
      setSpeechError('Could not start microphone capture. Please try again.');
    }
  }

  async function handleConfirmAndSave() {
    setSaveError(null);
    setSaveSuccess(null);

    if (intent === 'JOB') {
      if (!jobTitle.trim() || jobTitle.trim().length < 2) {
        setSaveError('Please enter a clear job title before saving.');
        return;
      }
      const wageNum = Number(dailyWage);
      if (!Number.isFinite(wageNum) || wageNum < 50) {
        setSaveError('Please enter a valid daily wage (minimum ₹50) before saving.');
        return;
      }

      setSaving(true);
      try {
        await api.createJob({
          workerId: worker.id,
          employerName: employerName.trim() || undefined,
          jobTitle: jobTitle.trim(),
          dailyWage: wageNum,
          expectedDuration: expectedDuration ? Number(expectedDuration) : null,
          workingHours: workingHours.trim() || undefined,
          responsibilities: responsibilities.trim() || undefined,
          paymentDate: paymentDate || undefined,
          paymentTerms: paymentTerms.trim() || undefined,
        });
        await onDataUpdated();
        const msg = 'Your job details have been recorded successfully.';
        setSaveSuccess(msg);
        speakAloud(msg, language, muted);
        setIntent(null);
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Unable to save job.');
      } finally {
        setSaving(false);
      }
    } else if (intent === 'WORKDAY') {
      if (!selectedJobId) {
        setSaveError('Please select which job you worked on (or record a job first).');
        return;
      }
      const daysNum = Number(completedDays);
      if (!Number.isInteger(daysNum) || daysNum <= 0) {
        setSaveError('Please enter at least 1 completed workday.');
        return;
      }

      setSaving(true);
      try {
        await api.recordWorkday({
          jobId: selectedJobId,
          completedDays: daysNum,
          workDate: entryDate,
          confirmExceedDuration,
        });
        const updatedSummary = await api.getJobSummary(selectedJobId);
        await onDataUpdated();
        const msg = `Recorded ${daysNum} completed workdays. Your expected earnings for this job are ${Math.round(
          updatedSummary.expectedEarnings
        )} rupees.`;
        setSaveSuccess(msg);
        speakAloud(msg, language, muted);
        setIntent(null);
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Unable to record workdays.');
      } finally {
        setSaving(false);
      }
    } else if (intent === 'PAYMENT') {
      if (!selectedJobId) {
        setSaveError('Please select which job this payment belongs to.');
        return;
      }
      const amt = Number(paymentAmount);
      if (!Number.isFinite(amt) || amt <= 0) {
        setSaveError('Please enter a valid payment amount greater than ₹0.');
        return;
      }

      setSaving(true);
      try {
        await api.recordPayment({
          jobId: selectedJobId,
          amount: amt,
          paymentDate: entryDate,
          paymentMethod,
          clientRequestId: `voice-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        });
        const updatedSummary = await api.getJobSummary(selectedJobId);
        await onDataUpdated();
        const msg = `Payment of ${Math.round(amt)} rupees saved. Your pending payment is ${Math.round(
          updatedSummary.outstandingAmount
        )} rupees.`;
        setSaveSuccess(msg);
        speakAloud(msg, language, muted);
        setIntent(null);
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Unable to record payment.');
      } finally {
        setSaving(false);
      }
    }
  }

  const selectedJob = jobs.find((j) => j.job.id === selectedJobId);
  const previewEarnings =
    selectedJob && Number(completedDays) > 0
      ? selectedJob.job.dailyWage * Number(completedDays)
      : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 pb-24 md:pb-12 space-y-6">
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18211C]">
              {t.voiceAssistant}
            </h1>
            <p className="mt-1 text-sm text-[#47554C]">
              Speak naturally to record a new job, completed workdays, or received payment. Nothing is saved until you confirm.
            </p>
          </div>

          <select
            aria-label="Speech Recognition Language"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            className="min-h-[44px] rounded-xl border border-[#D8D4CB] bg-white px-3.5 py-2 text-sm font-semibold text-[#18211C]"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeName} ({l.code})
              </option>
            ))}
          </select>
        </div>

        {!speechSupported && (
          <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#FFF7ED] border border-[#FED7AA] p-4 text-sm text-[#9A3412]">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">Browser voice recognition unavailable</p>
              <p className="mt-1">
                This browser does not support the Web Speech Recognition API. Use Google Chrome or Microsoft Edge for live microphone capture, or type / select a sample phrase below to use the deterministic parser.
              </p>
            </div>
          </div>
        )}

        {/* Prominent Microphone Button */}
        <div className="mt-8 flex flex-col items-center text-center">
          <button
            type="button"
            onClick={handleStartListening}
            className={`h-24 w-24 rounded-full flex items-center justify-center shadow-md transition-transform active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C2410C] ${
              listening
                ? 'bg-[#DC2626] text-white'
                : 'bg-[#C2410C] text-white hover:bg-[#9A3412]'
            }`}
            aria-label={listening ? 'Stop microphone listening' : 'Start microphone listening'}
          >
            {listening ? <MicOff className="h-10 w-10" /> : <Mic className="h-10 w-10" />}
          </button>

          <p className="mt-4 font-display text-lg font-bold text-[#18211C]">
            {listening ? t.listening : t.tapToSpeak}
          </p>
          {speechStatus && <p className="mt-1 text-xs text-[#14532D] font-medium">{speechStatus}</p>}
        </div>

        {/* Transcript / Manual Fallback Input */}
        <div className="mt-6">
          <label htmlFor="voice-transcript" className="block text-sm font-semibold text-[#18211C]">
            Recognized Speech (or type / edit here)
          </label>
          <textarea
            id="voice-transcript"
            rows={3}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder='Example: "I am working as an electrician for 10 days. My daily wage is 800 rupees. Payment will be made after the work is completed."'
            className="mt-2 w-full rounded-xl border border-[#D8D4CB] p-3.5 text-base focus:border-[#14532D] focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => analyzeText(transcript)}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F22] transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Extract Details for Review</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTranscript('');
                setIntent(null);
                setSpeechError(null);
                setSaveError(null);
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-[#5A675F] hover:text-[#18211C] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Sample Voice Phrases */}
        <div className="mt-6 pt-5 border-t border-[#EFECE6]">
          <p className="text-xs font-semibold text-[#5A675F] mb-2.5">
            Try a sample phrase (for quick demonstration or devices without a microphone):
          </p>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_UTTERANCES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setTranscript(sample.text);
                  analyzeText(sample.text);
                }}
                className="min-h-[38px] rounded-lg border border-[#D8D4CB] bg-[#F7F6F2] px-3 py-1.5 text-xs font-medium text-[#18211C] hover:bg-[#EFECE6] cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {speechError && (
          <div role="alert" className="mt-5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
            {speechError}
          </div>
        )}

        {saveSuccess && (
          <div className="mt-5 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] p-4 flex items-center justify-between gap-4 text-sm text-[#14532D]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="font-semibold">{saveSuccess}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="min-h-[38px] rounded-lg bg-[#14532D] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              View Dashboard
            </button>
          </div>
        )}
      </div>

      {/* Review & Confirm Gate */}
      {intent && (
        <section className="rounded-2xl border border-[#14532D]/30 bg-white p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFECE6]">
            <div>
              <p className="text-xs font-semibold text-[#14532D]">
                Step 2: Review & Correct Before Saving
              </p>
              <h2 className="font-display text-xl font-bold text-[#18211C]">
                {intent === 'JOB'
                  ? 'Confirm New Job Details'
                  : intent === 'WORKDAY'
                  ? 'Confirm Completed Workdays'
                  : 'Confirm Received Payment'}
              </h2>
            </div>

            <div className="flex gap-1 bg-[#F0EFE9] p-1 rounded-lg">
              {(['JOB', 'WORKDAY', 'PAYMENT'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setIntent(m)}
                  className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    intent === m ? 'bg-white text-[#14532D]' : 'text-[#5A675F]'
                  }`}
                >
                  {m === 'JOB' ? 'New Job' : m === 'WORKDAY' ? 'Workdays' : 'Payment'}
                </button>
              ))}
            </div>
          </div>

          {parserNote && <p className="text-xs text-[#5A675F]">{parserNote}</p>}

          {missingFields.length > 0 && (
            <div className="rounded-xl bg-[#FFF7ED] border border-[#FED7AA] p-4 text-sm text-[#9A3412]">
              <p className="font-semibold">Some details were not spoken:</p>
              <p className="mt-1">
                Please provide or verify: {missingFields.join(', ')}. ShramSetu never guesses missing wages or dates.
              </p>
            </div>
          )}

          {saveError && (
            <div role="alert" className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
              {saveError}
            </div>
          )}

          {intent === 'JOB' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Job Title *</label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g., Electrician Work"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Work Type</label>
                <select
                  value={workType}
                  onChange={(e) => {
                    setWorkType(e.target.value);
                    if (!jobTitle) setJobTitle(`${e.target.value} Work`);
                  }}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] bg-white px-3.5 py-2 text-base"
                >
                  <option value="">Not recognized — select work type</option>
                  {WORK_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Daily Wage (₹) *</label>
                <input
                  type="number"
                  value={dailyWage}
                  onChange={(e) => setDailyWage(e.target.value)}
                  placeholder="Enter daily wage"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Expected Duration (Days)</label>
                <input
                  type="number"
                  value={expectedDuration}
                  onChange={(e) => setExpectedDuration(e.target.value)}
                  placeholder="Not spoken — enter days"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base tabular-nums"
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
                <label className="block text-sm font-semibold text-[#18211C]">Payment Terms</label>
                <input
                  type="text"
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  placeholder="e.g., After work is completed"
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
            </div>
          )}

          {intent === 'WORKDAY' && (
            <div className="space-y-4">
              {jobs.length === 0 ? (
                <p className="text-sm text-[#991B1B]">
                  You do not have any jobs recorded yet. Switch to &ldquo;New Job&rdquo; above first.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#18211C]">Select Job *</label>
                    <select
                      value={selectedJobId}
                      onChange={(e) => setSelectedJobId(Number(e.target.value))}
                      className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] bg-white px-3 py-2 text-base"
                    >
                      {jobs.map((j) => (
                        <option key={j.job.id} value={j.job.id}>
                          {j.job.jobTitle} ({formatRupees(j.job.dailyWage)}/day)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#18211C]">Completed Days *</label>
                    <input
                      type="number"
                      min={1}
                      value={completedDays}
                      onChange={(e) => setCompletedDays(e.target.value)}
                      className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#18211C]">Work Date</label>
                    <input
                      type="date"
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                      className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                    />
                  </div>
                </div>
              )}

              {previewEarnings !== null && selectedJob && (
                <div className="rounded-xl bg-[#F7F6F2] p-4 text-sm">
                  <p className="font-semibold text-[#18211C] tabular-nums">
                    Earnings for these days: {formatRupees(selectedJob.job.dailyWage)} × {completedDays} ={' '}
                    <span className="text-[#14532D]">{formatRupees(previewEarnings)}</span>
                  </p>
                  {selectedJob.job.expectedDuration &&
                    selectedJob.totalCompletedDays + Number(completedDays) >
                      selectedJob.job.expectedDuration && (
                      <label className="mt-3 flex items-start gap-2.5 text-sm text-[#9A3412] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={confirmExceedDuration}
                          onChange={(e) => setConfirmExceedDuration(e.target.checked)}
                          className="mt-1 h-4 w-4"
                        />
                        <span>
                          Total days ({selectedJob.totalCompletedDays + Number(completedDays)}) exceed agreed duration ({selectedJob.job.expectedDuration} days). Confirm extra days worked.
                        </span>
                      </label>
                    )}
                </div>
              )}
            </div>
          )}

          {intent === 'PAYMENT' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Select Job *</label>
                <select
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(Number(e.target.value))}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] bg-white px-3 py-2 text-base"
                >
                  {jobs.map((j) => (
                    <option key={j.job.id} value={j.job.id}>
                      {j.job.jobTitle} (Pending: {formatRupees(j.outstandingAmount)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Amount Received (₹) *</label>
                <input
                  type="number"
                  min={1}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Payment Date</label>
                <input
                  type="date"
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#18211C]">Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] bg-white px-3 py-2 text-base"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmAndSave}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-6 py-3 text-base font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : t.confirmAndSave}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                speakAloud(
                  intent === 'JOB'
                    ? `Please confirm: ${jobTitle || 'Job'}, daily wage ${dailyWage || 'not set'} rupees.`
                    : intent === 'WORKDAY'
                    ? `Please confirm ${completedDays || 0} completed workdays.`
                    : `Please confirm payment of ${paymentAmount || 0} rupees.`,
                  language,
                  muted
                )
              }
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-[#D8D4CB] bg-white px-4 py-3 text-sm font-semibold text-[#18211C] hover:bg-[#F7F6F2] cursor-pointer"
            >
              <Volume2 className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
              <span>Read Back</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
