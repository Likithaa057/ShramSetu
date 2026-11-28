import { useState } from 'react';
import { Briefcase, Calculator, CheckCircle2 } from 'lucide-react';
import { formatRupees } from '../i18n/translations';
import { api } from '../services/api';
import type { AppPage, JobSummary } from '../types/shramsetu';

interface WorkHistoryPageProps {
  jobs: JobSummary[];
  onRefresh: () => Promise<void>;
  onSelectJobForSummary: (jobId: number) => void;
  onNavigate: (page: AppPage) => void;
}

export function WorkHistoryPage({
  jobs,
  onRefresh,
  onSelectJobForSummary,
  onNavigate,
}: WorkHistoryPageProps) {
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const filtered = jobs.filter((item) => {
    if (filter === 'ALL') return true;
    return item.job.status === filter;
  });

  async function handleStatusChange(jobId: number, status: 'ACTIVE' | 'COMPLETED') {
    setUpdatingId(jobId);
    try {
      await api.updateJobStatus(jobId, status);
      await onRefresh();
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 pb-24 md:pb-12 space-y-6">
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#18211C]">Work History</h1>
          <p className="mt-1 text-sm text-[#47554C]">
            Every job is tracked separately with its daily wage, workdays, payments, and pending balance.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#F0EFE9] p-1">
          {(['ALL', 'ACTIVE', 'COMPLETED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                filter === tab ? 'bg-white text-[#14532D]' : 'text-[#5A675F] hover:text-[#18211C]'
              }`}
            >
              {tab === 'ALL' ? 'All Jobs' : tab === 'ACTIVE' ? 'Active' : 'Completed'}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-10 text-center">
          <Briefcase className="mx-auto h-10 w-10 text-[#8A968E]" aria-hidden="true" />
          <p className="mt-3 font-display text-lg font-bold text-[#18211C]">No jobs match this filter</p>
          <p className="mt-1 text-sm text-[#5A675F]">
            Record a new job agreement or switch the status filter above.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('new-job')}
            className="mt-5 min-h-[46px] rounded-xl bg-[#C2410C] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            Record a New Job
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <article
              key={item.job.id}
              className="rounded-2xl border border-[#E5E2DC] bg-white p-6 flex flex-col gap-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-[#EFECE6]">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#18211C]">
                    {item.job.jobTitle}
                  </h2>
                  <p className="mt-1 text-sm text-[#5A675F]">
                    {item.job.employerName || 'Employer not specified'} · Started{' '}
                    {item.job.startDate || 'Not set'} · Status: {item.job.status}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectJobForSummary(item.job.id)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-[#14532D] px-3.5 py-2 text-xs font-semibold text-[#14532D] hover:bg-[#ECFDF3] cursor-pointer"
                  >
                    <Calculator className="h-4 w-4" aria-hidden="true" />
                    <span>Wage Summary</span>
                  </button>

                  {item.job.status !== 'COMPLETED' ? (
                    <button
                      type="button"
                      disabled={updatingId === item.job.id}
                      onClick={() => handleStatusChange(item.job.id, 'COMPLETED')}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#F0EFE9] px-3.5 py-2 text-xs font-semibold text-[#18211C] hover:bg-[#E5E2DC] cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
                      <span>Mark Completed</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={updatingId === item.job.id}
                      onClick={() => handleStatusChange(item.job.id, 'ACTIVE')}
                      className="min-h-[42px] rounded-xl bg-[#F0EFE9] px-3.5 py-2 text-xs font-semibold text-[#18211C] hover:bg-[#E5E2DC] cursor-pointer"
                    >
                      Reopen Job
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm">
                <div>
                  <p className="text-xs text-[#5A675F]">Daily Wage</p>
                  <p className="mt-1 font-bold text-[#18211C] tabular-nums">
                    {formatRupees(item.job.dailyWage)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5A675F]">Completed Days</p>
                  <p className="mt-1 font-bold text-[#18211C] tabular-nums">
                    {item.totalCompletedDays}
                    {item.job.expectedDuration ? ` / ${item.job.expectedDuration}` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5A675F]">Expected Earnings</p>
                  <p className="mt-1 font-bold text-[#18211C] tabular-nums">
                    {formatRupees(item.expectedEarnings)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5A675F]">Received Payments</p>
                  <p className="mt-1 font-bold text-[#14532D] tabular-nums">
                    {formatRupees(item.totalReceivedPayments)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#5A675F]">
                    {item.isOverpaid ? 'Advance Received' : 'Outstanding'}
                  </p>
                  <p
                    className={`mt-1 font-bold tabular-nums ${
                      item.isOverpaid ? 'text-[#14532D]' : 'text-[#C2410C]'
                    }`}
                  >
                    {item.isOverpaid
                      ? formatRupees(item.overpaidAmount)
                      : formatRupees(item.outstandingAmount)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
