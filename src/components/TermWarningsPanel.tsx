import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { TermWarning } from '../types/shramsetu';

interface TermWarningsPanelProps {
  warnings: TermWarning[];
  disclaimer?: string;
  jobTitle?: string;
}

export function TermWarningsPanel({ warnings, disclaimer, jobTitle }: TermWarningsPanelProps) {
  return (
    <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE6]">
        <h3 className="font-display text-lg font-bold text-[#18211C]">
          {jobTitle ? `Employment Term Check: ${jobTitle}` : 'Employment Term Explanation'}
        </h3>
        <span className="text-xs font-medium text-[#5A675F]">
          {warnings.length === 0
            ? 'All key work terms recorded'
            : `${warnings.length} item${warnings.length > 1 ? 's' : ''} need clarity`}
        </span>
      </div>

      {warnings.length === 0 ? (
        <div className="mt-4 flex items-start gap-3 rounded-xl bg-[#ECFDF3] p-4 text-[#14532D]">
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm leading-relaxed">
            Your daily wage, working hours, responsibilities, employer name, and payment schedule are all recorded for this job.
          </p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-[#EFECE6]">
          {warnings.map((w) => (
            <li key={w.code} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
              <AlertTriangle
                className={`h-5 w-5 shrink-0 mt-0.5 ${
                  w.severity === 'HIGH' ? 'text-[#C2410C]' : 'text-[#B45309]'
                }`}
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-[#18211C]">
                  {w.title}{' '}
                  <span className="text-xs font-normal text-[#5A675F]">· {w.severity.toLowerCase()} priority</span>
                </p>
                <p className="mt-1 text-sm text-[#47554C] leading-relaxed">{w.explanation}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-[#F7F6F2] p-3.5 text-xs text-[#47554C] leading-relaxed">
        <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#14532D]" aria-hidden="true" />
        <p>
          {disclaimer ||
            'ShramSetu helps maintain personal employment records in simple language. It does not independently verify employer statements, provide legal advice, or guarantee legal enforcement.'}
        </p>
      </div>
    </div>
  );
}
