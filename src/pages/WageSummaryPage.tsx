import { Calculator, Info, Volume2 } from 'lucide-react';
import { TermWarningsPanel } from '../components/TermWarningsPanel';
import { formatRupees } from '../i18n/translations';
import { speakAloud } from '../services/speech';
import type { AppPage, JobSummary, LanguageCode } from '../types/shramsetu';

interface WageSummaryPageProps {
  jobs: JobSummary[];
  selectedJobId: number | null;
  onSelectJob: (jobId: number) => void;
  language: LanguageCode;
  muted: boolean;
  onNavigate: (page: AppPage) => void;
}

export function WageSummaryPage({
  jobs,
  selectedJobId,
  onSelectJob,
  language,
  muted,
  onNavigate,
}: WageSummaryPageProps) {
  if (jobs.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8 text-center">
          <Calculator className="mx-auto h-10 w-10 text-[#14532D]" />
          <h1 className="mt-3 font-display text-2xl font-bold text-[#18211C]">Wage Summary</h1>
          <p className="mt-2 text-sm text-[#47554C]">
            Record a job first to see transparent daily-wage calculations and pending balances.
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

  const activeSummary = jobs.find((j) => j.job.id === selectedJobId) || jobs[0];

  function handleReadSummary() {
    const msg = activeSummary.isOverpaid
      ? `For ${activeSummary.job.jobTitle}, you completed ${activeSummary.totalCompletedDays} workdays. Expected earnings are ${Math.round(
          activeSummary.expectedEarnings
        )} rupees. You received ${Math.round(
          activeSummary.totalReceivedPayments
        )} rupees, which includes an advance of ${Math.round(activeSummary.overpaidAmount)} rupees.`
      : `For ${activeSummary.job.jobTitle}, you completed ${activeSummary.totalCompletedDays} workdays. Expected earnings are ${Math.round(
          activeSummary.expectedEarnings
        )} rupees. Total received is ${Math.round(
          activeSummary.totalReceivedPayments
        )} rupees. Your pending payment is ${Math.round(activeSummary.outstandingAmount)} rupees.`;
    speakAloud(msg, language, muted);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 pb-24 md:pb-12 space-y-6">
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18211C]">
            Wage Calculation & Transparency Summary
          </h1>
          <p className="mt-1 text-sm text-[#47554C]">
            Only completed workdays are counted. Each job is calculated separately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Choose Job for Wage Summary"
            value={activeSummary.job.id}
            onChange={(e) => onSelectJob(Number(e.target.value))}
            className="min-h-[44px] rounded-xl border border-[#D8D4CB] bg-white px-3.5 py-2 text-sm font-semibold"
          >
            {jobs.map((j) => (
              <option key={j.job.id} value={j.job.id}>
                {j.job.jobTitle} ({j.job.status})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleReadSummary}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F3F22] cursor-pointer"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>Read Summary Aloud</span>
          </button>
        </div>
      </div>

      {/* Step-by-Step Wage Breakdown Card */}
      <section className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#EFECE6]">
          <h2 className="font-display text-xl font-bold text-[#18211C]">
            {activeSummary.job.jobTitle}
          </h2>
          <p className="text-sm text-[#5A675F]">
            {activeSummary.job.employerName || 'Employer not specified'} · Status: {activeSummary.job.status}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl bg-[#F7F6F2] p-5 space-y-3 text-sm">
            <h3 className="font-display text-base font-bold text-[#18211C]">
              Formula Breakdown
            </h3>
            <div className="flex justify-between">
              <span className="text-[#47554C]">Agreed Daily Wage</span>
              <span className="font-semibold tabular-nums">
                {formatRupees(activeSummary.job.dailyWage)} / day
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#47554C]">Completed Workdays Logged</span>
              <span className="font-semibold tabular-nums">
                {activeSummary.totalCompletedDays} day{activeSummary.totalCompletedDays === 1 ? '' : 's'}
                {activeSummary.job.expectedDuration
                  ? ` (out of ${activeSummary.job.expectedDuration} planned)`
                  : ''}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E5E2DC]">
              <span className="font-semibold text-[#18211C]">
                Expected Earnings ({formatRupees(activeSummary.job.dailyWage)} ×{' '}
                {activeSummary.totalCompletedDays})
              </span>
              <span className="font-bold text-[#18211C] tabular-nums">
                {formatRupees(activeSummary.expectedEarnings)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#47554C]">Total Received Payments</span>
              <span className="font-semibold text-[#14532D] tabular-nums">
                − {formatRupees(activeSummary.totalReceivedPayments)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E5E2DC] text-base">
              <span className="font-bold text-[#18211C]">Outstanding Amount</span>
              <span className="font-bold text-[#C2410C] tabular-nums">
                {formatRupees(activeSummary.outstandingAmount)}
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div className="rounded-xl border border-[#E5E2DC] p-5 space-y-2 text-sm">
              <h3 className="font-display text-base font-bold text-[#18211C]">Agreed Work Terms</h3>
              <p>
                <span className="text-[#5A675F]">Start Date:</span>{' '}
                <span className="font-medium">{activeSummary.job.startDate || 'Not set'}</span>
              </p>
              <p>
                <span className="text-[#5A675F]">Working Hours:</span>{' '}
                <span className="font-medium">{activeSummary.job.workingHours || 'Not set'}</span>
              </p>
              <p>
                <span className="text-[#5A675F]">Payment Date / Terms:</span>{' '}
                <span className="font-medium">
                  {activeSummary.job.paymentDate || activeSummary.job.paymentTerms || 'Not set'}
                </span>
              </p>
              <p>
                <span className="text-[#5A675F]">Responsibilities:</span>{' '}
                <span className="font-medium">{activeSummary.job.responsibilities || 'Not set'}</span>
              </p>
            </div>

            {activeSummary.isOverpaid && activeSummary.overpaymentExplanation && (
              <div className="rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] p-4 flex items-start gap-2.5 text-sm text-[#14532D]">
                <Info className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">Advance / Overpayment Explanation</p>
                  <p className="mt-1 leading-relaxed">{activeSummary.overpaymentExplanation}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('workdays')}
                className="flex-1 min-h-[44px] rounded-xl border border-[#14532D] px-4 py-2 text-sm font-semibold text-[#14532D] hover:bg-[#ECFDF3] cursor-pointer"
              >
                + Add Workdays
              </button>
              <button
                type="button"
                onClick={() => onNavigate('payments')}
                className="flex-1 min-h-[44px] rounded-xl bg-[#C2410C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9A3412] cursor-pointer"
              >
                + Record Payment
              </button>
            </div>
          </div>
        </div>
      </section>

      <TermWarningsPanel
        jobTitle={activeSummary.job.jobTitle}
        warnings={activeSummary.termWarnings}
        disclaimer={activeSummary.disclaimer}
      />
    </div>
  );
}
