import {
  Briefcase,
  CalendarCheck2,
  History,
  IndianRupee,
  Mic,
  PlusCircle,
  Volume2,
} from 'lucide-react';
import { TermWarningsPanel } from '../components/TermWarningsPanel';
import { formatRupees, TRANSLATIONS } from '../i18n/translations';
import { speakAloud } from '../services/speech';
import type { AppPage, LanguageCode, WorkerDashboard } from '../types/shramsetu';

interface DashboardPageProps {
  dashboard: WorkerDashboard | null;
  loading: boolean;
  language: LanguageCode;
  muted: boolean;
  onNavigate: (page: AppPage) => void;
  onSelectJobForSummary: (jobId: number) => void;
}

export function DashboardPage({
  dashboard,
  loading,
  language,
  muted,
  onNavigate,
  onSelectJobForSummary,
}: DashboardPageProps) {
  const t = TRANSLATIONS[language];

  if (loading || !dashboard) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8 text-center text-[#5A675F]">
          Loading your work records...
        </div>
      </div>
    );
  }

  const { worker, jobs, recentWorkdays, recentPayments } = dashboard;
  const jobsMap = new Map(jobs.map((j) => [j.job.id, j.job.jobTitle]));
  const allWarnings = jobs.flatMap((j) =>
    j.termWarnings.map((w) => ({ ...w, jobTitle: j.job.jobTitle, jobId: j.job.id }))
  );

  function handleReadBalanceAloud() {
    if (!dashboard) return;
    const msg = `Hello ${worker.name}. Your total expected earnings are ${Math.round(
      dashboard.totalExpectedEarnings
    )} rupees. You have received ${Math.round(
      dashboard.totalReceivedPayments
    )} rupees. Your pending payment is ${Math.round(dashboard.totalOutstandingAmount)} rupees.`;
    speakAloud(msg, language, muted);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 pb-24 md:pb-12 space-y-8">
      {/* A. Worker Profile Strip + Speak CTA */}
      <section className="rounded-2xl border border-[#E5E2DC] bg-white p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#5A675F]">
            Worker Profile · {worker.workType} · {worker.language}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#18211C]">
            {worker.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#47554C]">
            <span className="tabular-nums">Phone: {worker.phone}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Default Wage: {formatRupees(worker.dailyWage)}/day</span>
            {worker.location && (
              <>
                <span aria-hidden="true">·</span>
                <span>{worker.location}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleReadBalanceAloud}
            className="min-h-[48px] inline-flex items-center gap-2 rounded-xl border border-[#D8D4CB] bg-[#F7F6F2] px-4 py-2.5 text-sm font-semibold text-[#18211C] hover:bg-[#EFECE6] transition-colors cursor-pointer"
          >
            <Volume2 className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
            <span>Read Balance Aloud</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('voice')}
            className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#C2410C] px-5 py-2.5 text-sm sm:text-base font-semibold text-white hover:bg-[#9A3412] transition-colors cursor-pointer"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            <span>{t.tapToSpeak}</span>
          </button>
        </div>
      </section>

      {/* B. Earnings Overview */}
      <section aria-label="Earnings Overview">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
            <p className="text-sm font-medium text-[#5A675F]">{t.expectedEarnings}</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#18211C] tabular-nums">
              {formatRupees(dashboard.totalExpectedEarnings)}
            </p>
            <p className="mt-2 text-xs text-[#5A675F] tabular-nums">
              Calculated from {dashboard.totalCompletedDays} completed workday
              {dashboard.totalCompletedDays === 1 ? '' : 's'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
            <p className="text-sm font-medium text-[#5A675F]">{t.receivedPayments}</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#14532D] tabular-nums">
              {formatRupees(dashboard.totalReceivedPayments)}
            </p>
            <p className="mt-2 text-xs text-[#5A675F]">
              Confirmed cash, UPI & bank payments recorded
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
            <p className="text-sm font-medium text-[#5A675F]">{t.outstandingAmount}</p>
            <p className="mt-2 font-display text-3xl font-bold text-[#C2410C] tabular-nums">
              {formatRupees(dashboard.totalOutstandingAmount)}
            </p>
            <p className="mt-2 text-xs text-[#5A675F] tabular-nums">
              {dashboard.totalOverpaidAmount > 0
                ? `Includes ${formatRupees(dashboard.totalOverpaidAmount)} advance received on a job`
                : 'Expected earnings minus received payments'}
            </p>
          </div>
        </div>
      </section>

      {/* C. Quick Actions */}
      <section aria-label="Quick Actions">
        <h2 className="font-display text-lg font-bold text-[#18211C] mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onNavigate('new-job')}
            className="min-h-[64px] flex items-center gap-3.5 rounded-2xl border border-[#E5E2DC] bg-white p-4 text-left hover:border-[#14532D] transition-colors cursor-pointer"
          >
            <PlusCircle className="h-6 w-6 text-[#14532D] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#18211C]">{t.recordJob}</p>
              <p className="text-xs text-[#5A675F]">Save wage & work agreement</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('workdays')}
            className="min-h-[64px] flex items-center gap-3.5 rounded-2xl border border-[#E5E2DC] bg-white p-4 text-left hover:border-[#14532D] transition-colors cursor-pointer"
          >
            <CalendarCheck2 className="h-6 w-6 text-[#14532D] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#18211C]">Record Workdays</p>
              <p className="text-xs text-[#5A675F]">Log completed workdays</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('payments')}
            className="min-h-[64px] flex items-center gap-3.5 rounded-2xl border border-[#E5E2DC] bg-white p-4 text-left hover:border-[#14532D] transition-colors cursor-pointer"
          >
            <IndianRupee className="h-6 w-6 text-[#C2410C] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#18211C]">Record Payment</p>
              <p className="text-xs text-[#5A675F]">Log cash or UPI received</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="min-h-[64px] flex items-center gap-3.5 rounded-2xl border border-[#E5E2DC] bg-white p-4 text-left hover:border-[#14532D] transition-colors cursor-pointer"
          >
            <History className="h-6 w-6 text-[#14532D] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-[#18211C]">{t.workHistory}</p>
              <p className="text-xs text-[#5A675F]">All jobs & wage breakdowns</p>
            </div>
          </button>
        </div>
      </section>

      {/* D. Recent Activity & Active Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-[#E5E2DC] bg-white p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#EFECE6]">
            <h2 className="font-display text-lg font-bold text-[#18211C]">Your Recorded Jobs</h2>
            <button
              type="button"
              onClick={() => onNavigate('new-job')}
              className="text-sm font-semibold text-[#14532D] hover:underline cursor-pointer"
            >
              + Add Job
            </button>
          </div>

          {jobs.length === 0 ? (
            <div className="py-10 text-center">
              <Briefcase className="mx-auto h-9 w-9 text-[#8A968E]" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-[#18211C]">No jobs recorded yet</p>
              <p className="mt-1 text-sm text-[#5A675F]">
                Tap &ldquo;Speak Now&rdquo; or &ldquo;Record Job&rdquo; to document your first work agreement.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EFECE6]">
              {jobs.slice(0, 4).map((item) => (
                <li key={item.job.id} className="py-4 first:pt-3 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectJobForSummary(item.job.id)}
                      className="text-left font-semibold text-[#18211C] hover:text-[#14532D] hover:underline cursor-pointer"
                    >
                      {item.job.jobTitle}
                    </button>
                    <p className="mt-0.5 text-xs text-[#5A675F] tabular-nums">
                      {item.job.employerName || 'Employer not specified'} · {formatRupees(item.job.dailyWage)}/day ·{' '}
                      {item.totalCompletedDays} day{item.totalCompletedDays === 1 ? '' : 's'} worked · {item.job.status}
                    </p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="text-sm font-bold text-[#C2410C] tabular-nums">
                      {item.isOverpaid
                        ? `Advance: ${formatRupees(item.overpaidAmount)}`
                        : `Pending: ${formatRupees(item.outstandingAmount)}`}
                    </p>
                    <p className="text-xs text-[#5A675F] tabular-nums">
                      Earned {formatRupees(item.expectedEarnings)} · Paid {formatRupees(item.totalReceivedPayments)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#18211C] pb-3 border-b border-[#EFECE6]">
              Recent Workdays & Payments
            </h2>

            {recentWorkdays.length === 0 && recentPayments.length === 0 ? (
              <p className="py-6 text-sm text-[#5A675F]">
                No workdays or payments logged yet. Use Voice Assistant or Quick Actions above to add your first entry.
              </p>
            ) : (
              <div className="mt-3 space-y-4">
                {recentWorkdays.slice(0, 3).map((wd) => (
                  <div key={`wd-${wd.id}`} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-[#18211C]">
                        +{wd.completedDays} workday{wd.completedDays === 1 ? '' : 's'}
                      </p>
                      <p className="text-xs text-[#5A675F]">
                        {jobsMap.get(wd.jobId) || 'Job'} · {wd.workDate}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#14532D]">Workday</span>
                  </div>
                ))}

                {recentPayments.slice(0, 3).map((pm) => (
                  <div key={`pm-${pm.id}`} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-semibold text-[#14532D] tabular-nums">
                        +{formatRupees(pm.amount)} received
                      </p>
                      <p className="text-xs text-[#5A675F]">
                        {jobsMap.get(pm.jobId) || 'Job'} · {pm.paymentMethod} · {pm.paymentDate}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#C2410C]">Payment</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* E. Employment Term Explanation Highlights */}
      {jobs.length > 0 && (
        <section>
          <TermWarningsPanel
            warnings={allWarnings.slice(0, 5).map((w) => ({
              ...w,
              title: `${w.title} (${w.jobTitle})`,
            }))}
            disclaimer={jobs[0].disclaimer}
          />
        </section>
      )}
    </div>
  );
}
