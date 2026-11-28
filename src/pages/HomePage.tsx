import { useState } from 'react';
import {
  ArrowRight,
  Calculator,
  FileCheck2,
  Languages,
  Mic,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import { LANGUAGES, TRANSLATIONS } from '../i18n/translations';
import type { AppPage, LanguageCode } from '../types/shramsetu';

interface HomePageProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onNavigate: (page: AppPage) => void;
}

export function HomePage({ language, onLanguageChange, onNavigate }: HomePageProps) {
  const t = TRANSLATIONS[language];
  const [heroImgError, setHeroImgError] = useState(false);
  const [voiceImgError, setVoiceImgError] = useState(false);
  const [ledgerImgError, setLedgerImgError] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#18211C]">
      {/* Language Selector Strip */}
      <div className="border-b border-[#E5E2DC] bg-white">
        <div className="mx-auto flex flex-wrap items-center justify-between gap-3 max-w-6xl px-4 py-2.5 sm:px-6">
          <p className="text-xs sm:text-sm font-medium text-[#47554C]">
            {t.tagline}
          </p>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Choose Language">
            <Languages className="h-4 w-4 text-[#14532D] mr-1" aria-hidden="true" />
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => onLanguageChange(lang.code)}
                className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  language === lang.code
                    ? 'bg-[#14532D] text-white'
                    : 'bg-[#F0EFE9] text-[#3D4A42] hover:bg-[#E5E2DC]'
                }`}
              >
                {lang.nativeName}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-sm font-semibold text-[#14532D] tracking-tight">
                ShramSetu · Voice-First Wage & Work Ledger
              </p>
              <h1
                className="mt-3 font-display font-bold tracking-tight text-[#18211C] text-balance"
                style={{ fontSize: 'clamp(2.1rem, 4vw, 3.25rem)', lineHeight: 1.1 }}
              >
                {t.heroTitle}
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#47554C] leading-relaxed max-w-xl">
                {t.heroDesc}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#C2410C] px-6 py-3 text-base font-semibold text-white hover:bg-[#9A3412] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{t.getStarted}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="min-h-[48px] inline-flex items-center justify-center rounded-xl border border-[#14532D] bg-white px-6 py-3 text-base font-semibold text-[#14532D] hover:bg-[#ECFDF3] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {t.workerLogin}
                </button>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E5E2DC] grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="font-display text-lg font-bold text-[#14532D] tabular-nums">5 Languages</p>
                <p className="text-xs text-[#5A675F] mt-0.5">English, Hindi, Kannada, Telugu, Tamil</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-[#14532D]">Voice-First</p>
                <p className="text-xs text-[#5A675F] mt-0.5">Speak workdays & payments hands-free</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-[#14532D]">Zero Lock-In</p>
                <p className="text-xs text-[#5A675F] mt-0.5">No paid API keys required to run</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] overflow-hidden rounded-2xl border border-[#E5E2DC] bg-[#14532D] relative">
              {!heroImgError ? (
                <img
                  src="/src/assets/images/hero_shramsetu_workers_1795854519512.jpg"
                  alt="Indian skilled electrician checking work and wage records on a mobile phone at a construction site"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="h-full w-full object-cover min-h-[280px] lg:min-h-[420px]"
                />
              ) : (
                <div className="flex h-full min-h-[320px] flex-col justify-end p-8 bg-gradient-to-br from-[#14532D] to-[#1E3A2F] text-white">
                  <Mic className="h-10 w-10 text-[#FDBA74] mb-4" aria-hidden="true" />
                  <p className="font-display text-2xl font-bold">{t.tagline}</p>
                  <p className="mt-2 text-sm text-white/85">
                    Record daily wages, completed workdays, and cash or UPI payments in seconds.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Asymmetric Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 border-t border-[#E5E2DC]">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#14532D]">Key Capabilities</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#18211C] text-balance">
            {t.featuresHeading}
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Primary Feature Card */}
          <div className="md:col-span-7 rounded-2xl border border-[#E5E2DC] bg-white overflow-hidden flex flex-col justify-between">
            <div className="p-6 sm:p-7">
              <div className="flex items-center gap-3 text-[#C2410C]">
                <Mic className="h-6 w-6" aria-hidden="true" />
                <h3 className="font-display text-xl font-bold text-[#18211C]">
                  Speak Naturally — Confirm Before Saving
                </h3>
              </div>
              <p className="mt-3 text-sm sm:text-base text-[#47554C] leading-relaxed">
                Say: &ldquo;I am working as an electrician for 10 days. My daily wage is 800 rupees. Payment will be made after the work is completed.&rdquo; ShramSetu extracts every term, highlights anything missing, lets you edit mistakes, and saves only after your confirmation.
              </p>
            </div>
            <div className="aspect-[16/9] w-full overflow-hidden border-t border-[#EFECE6] bg-[#EFECE6]">
              {!voiceImgError ? (
                <img
                  src="/src/assets/images/voice_assistant_worker_1795854520555.jpg"
                  alt="Indian carpenter speaking into a smartphone to log work details"
                  referrerPolicy="no-referrer"
                  onError={() => setVoiceImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center p-6 text-sm text-[#47554C]">
                  Voice input in English, Hindi, Kannada, Telugu, and Tamil
                </div>
              )}
            </div>
          </div>

          {/* Right Stacked Features */}
          <div className="md:col-span-5 flex flex-col gap-6">
            <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
              <Calculator className="h-6 w-6 text-[#14532D]" aria-hidden="true" />
              <h3 className="mt-3 font-display text-lg font-bold text-[#18211C]">
                Transparent Pending Wage Math
              </h3>
              <p className="mt-2 text-sm text-[#47554C] leading-relaxed">
                Wages are calculated strictly from completed workdays: Expected Earnings = Daily Wage × Completed Workdays. Uncompleted days are never added automatically, and overpayments are explained clearly.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E2DC] bg-white overflow-hidden flex-1 flex flex-col justify-between">
              <div className="p-6">
                <ShieldAlert className="h-6 w-6 text-[#C2410C]" aria-hidden="true" />
                <h3 className="mt-3 font-display text-lg font-bold text-[#18211C]">
                  Missing Term Check & Voice Readout
                </h3>
                <p className="mt-2 text-sm text-[#47554C] leading-relaxed">
                  Flags unclear daily wages, missing payment dates, or unstated working hours in plain words, and reads your pending balance aloud.
                </p>
              </div>
              {!ledgerImgError && (
                <div className="h-44 w-full overflow-hidden border-t border-[#EFECE6]">
                  <img
                    src="/src/assets/images/wage_records_ledger_1795854520339.jpg"
                    alt="Worker checking personal wage records on a smartphone next to tools"
                    referrerPolicy="no-referrer"
                    onError={() => setLedgerImgError(true)}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 border-t border-[#E5E2DC]">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-[#14532D]">Simple Daily Workflow</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#18211C] text-balance">
            {t.howItWorksHeading}
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              step: '01',
              icon: FileCheck2,
              title: 'Create Worker Profile',
              body: 'Register once with your name, 10-digit mobile number, trade, daily wage, and preferred language.',
            },
            {
              step: '02',
              icon: Mic,
              title: 'Speak Job Agreement',
              body: 'Tap the microphone and describe your work, daily rate, duration, and payment terms. Review and confirm.',
            },
            {
              step: '03',
              icon: Calculator,
              title: 'Log Days & Payments',
              body: 'Say "I completed 5 working days" or "I received 2000 rupees today" as work progresses.',
            },
            {
              step: '04',
              icon: Volume2,
              title: 'Know What Is Pending',
              body: 'See and hear your exact earned, paid, and pending amounts for every job in one clear history.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-[#14532D] tabular-nums">
                    {item.step}
                  </span>
                  <Icon className="h-5 w-5 text-[#C2410C]" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[#18211C]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#47554C] leading-relaxed">{item.body}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-2xl bg-[#14532D] p-7 sm:p-9 text-white flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-xl">
            <h3 className="font-display text-2xl font-bold text-balance">
              Ready to record your work clearly?
            </h3>
            <p className="mt-2 text-sm sm:text-base text-white/85">
              Start a personal work and wage record in under one minute. Works directly in your browser.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="min-h-[48px] rounded-xl bg-[#C2410C] px-6 py-3 text-base font-semibold text-white hover:bg-[#9A3412] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.getStarted}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="min-h-[48px] rounded-xl bg-white px-6 py-3 text-base font-semibold text-[#14532D] hover:bg-[#F0EFE9] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.workerLogin}
            </button>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E5E2DC] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-[#5A675F]">
          <div>
            <p className="font-display text-sm font-bold text-[#14532D]">ShramSetu</p>
            <p className="mt-1">
              Personal work & wage documentation tool for informal workers in India · Built for Scaler × Wispr Hackathon Round 2
            </p>
          </div>
          <p className="max-w-md leading-relaxed">
            Note: ShramSetu helps workers maintain personal records. It does not independently verify employer statements, provide legal advice, or guarantee legal enforcement.
          </p>
        </div>
      </footer>
    </div>
  );
}
