import {
  Briefcase,
  History,
  Home,
  IndianRupee,
  LayoutDashboard,
  Mic,
  User,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import type { AppPage, LanguageCode, Worker } from '../types/shramsetu';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  worker: Worker | null;
  language: LanguageCode;
}

export function Navbar({ currentPage, onNavigate, worker, language }: NavbarProps) {
  const t = TRANSLATIONS[language];

  if (!worker) {
    return (
      <header className="sticky top-0 z-30 border-b border-[#E5E2DC] bg-[#F7F6F2]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-xl font-bold tracking-tight text-[#14532D] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
          >
            ShramSetu
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#3D4A42]">
            <a
              href="#features"
              onClick={(e) => {
                if (currentPage !== 'home') {
                  e.preventDefault();
                  onNavigate('home');
                }
              }}
              className="hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => {
                if (currentPage !== 'home') {
                  e.preventDefault();
                  onNavigate('home');
                }
              }}
              className="hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className={`hover:text-[#14532D] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currentPage === 'login' ? 'text-[#14532D] underline underline-offset-4' : ''
              }`}
            >
              {t.workerLogin}
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="min-h-[44px] rounded-xl bg-[#C2410C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9A3412] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
            >
              {t.getStarted}
            </button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#E5E2DC] bg-[#FFFFFF]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="font-display text-xl font-bold tracking-tight text-[#14532D] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
          >
            ShramSetu
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#3D4A42]">
            {(
              [
                ['dashboard', t.dashboard],
                ['new-job', t.recordJob],
                ['workdays', t.workdays],
                ['payments', t.payments],
                ['history', t.workHistory],
              ] as Array<[AppPage, string]>
            ).map(([page, label]) => (
              <button
                key={page}
                type="button"
                onClick={() => onNavigate(page)}
                className={`py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentPage === page
                    ? 'text-[#14532D] font-semibold underline underline-offset-8 decoration-2'
                    : 'hover:text-[#14532D]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(currentPage === 'voice' ? 'profile' : 'voice')}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#C2410C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#9A3412] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
            >
              {currentPage === 'voice' ? (
                <>
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>{t.profile}</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  <span>{t.speakNow}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb-Zone Tab Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#E5E2DC] bg-white/95 backdrop-blur-md"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {(
            [
              ['dashboard', Home, t.dashboard],
              ['voice', Mic, 'Voice'],
              ['workdays', Briefcase, t.workdays],
              ['payments', IndianRupee, t.payments],
              ['history', History, 'History'],
            ] as const
          ).map(([page, Icon, label]) => {
            const active = currentPage === page;
            return (
              <button
                key={page}
                type="button"
                onClick={() => onNavigate(page)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 cursor-pointer ${
                  active ? 'text-[#14532D] font-semibold' : 'text-[#5A675F]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="text-[11px] leading-tight truncate max-w-full">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export function WorkspaceToolbar({
  currentPage,
  onNavigate,
  worker,
  language,
  onLanguageChange,
  muted,
  onToggleMute,
}: {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  worker: Worker;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const t = TRANSLATIONS[language];
  return (
    <div className="border-b border-[#E5E2DC] bg-white">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-3 max-w-7xl px-4 py-2.5 sm:px-6 text-sm">
        <div className="flex flex-wrap items-center gap-2 text-[#47554C]">
          <span className="font-semibold text-[#18211C]">{worker.name}</span>
          <span aria-hidden="true">·</span>
          <span>{worker.workType}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{worker.phone}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('wage-summary')}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'wage-summary'
                ? 'bg-[#14532D] text-white'
                : 'bg-[#F0EFE9] text-[#18211C] hover:bg-[#E5E2DC]'
            }`}
          >
            <LayoutDashboard className="inline h-3.5 w-3.5 mr-1.5 -mt-0.5" aria-hidden="true" />
            {t.wageSummary}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'profile'
                ? 'bg-[#14532D] text-white'
                : 'bg-[#F0EFE9] text-[#18211C] hover:bg-[#E5E2DC]'
            }`}
          >
            {t.profile}
          </button>

          <select
            aria-label="Interface Language"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            className="min-h-[40px] rounded-lg border border-[#D8D4CB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#18211C]"
          >
            <option value="en-IN">English (en-IN)</option>
            <option value="hi-IN">हिन्दी (hi-IN)</option>
            <option value="kn-IN">ಕನ್ನಡ (kn-IN)</option>
            <option value="te-IN">తెలుగు (te-IN)</option>
            <option value="ta-IN">தமிழ் (ta-IN)</option>
          </select>

          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              muted
                ? 'border-[#D8D4CB] bg-[#F7F6F2] text-[#5A675F]'
                : 'border-[#14532D]/30 bg-[#ECFDF3] text-[#14532D]'
            }`}
          >
            {muted ? t.unmuteVoice : t.muteVoice}
          </button>
        </div>
      </div>
    </div>
  );
}
