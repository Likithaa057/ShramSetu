import { useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Phone, UserCheck } from 'lucide-react';
import { LANGUAGES, WORK_CATEGORIES } from '../i18n/translations';
import { api } from '../services/api';
import { speakAloud } from '../services/speech';
import type { AppPage, LanguageCode, Worker } from '../types/shramsetu';

interface AuthPageProps {
  mode: 'register' | 'login';
  language: LanguageCode;
  muted: boolean;
  onSuccess: (worker: Worker) => void;
  onNavigate: (page: AppPage) => void;
}

export function AuthPage({ mode, language, muted, onSuccess, onNavigate }: AuthPageProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [workType, setWorkType] = useState<string>('Electrician');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(language);
  const [dailyWage, setDailyWage] = useState('800');
  const [location, setLocation] = useState('');

  const [loginPhone, setLoginPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [registeredWorker, setRegisteredWorker] = useState<Worker | null>(null);

  const phoneRegex = /^[6-9]\d{9}$/;

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 letters).');
      return;
    }
    if (!phoneRegex.test(phone.trim())) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
      return;
    }
    const wageNum = Number(dailyWage);
    if (!Number.isFinite(wageNum) || wageNum < 50 || wageNum > 100000) {
      setError('Please enter a realistic daily wage between ₹50 and ₹1,00,000.');
      return;
    }

    setLoading(true);
    try {
      const created = await api.registerWorker({
        name: name.trim(),
        phone: phone.trim(),
        workType,
        language: preferredLanguage,
        dailyWage: wageNum,
        location: location.trim() || undefined,
      });
      setRegisteredWorker(created);
      speakAloud(
        `Welcome ${created.name}. Your ShramSetu worker profile has been created successfully.`,
        preferredLanguage,
        muted
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register right now.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!phoneRegex.test(loginPhone.trim())) {
      setError('Please enter your 10-digit Indian mobile number.');
      return;
    }

    setLoading(true);
    try {
      const worker = await api.loginWorker(loginPhone.trim());
      speakAloud(`Welcome back ${worker.name}.`, worker.language || language, muted);
      onSuccess(worker);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not find a worker with that phone number.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setLoading(true);
    try {
      const demo = await api.loadDemoWorker();
      onSuccess(demo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load demo profile.');
    } finally {
      setLoading(false);
    }
  }

  if (registeredWorker) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-7 sm:p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#14532D]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#18211C]">
            Registration Successful
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#47554C]">
            Welcome, <span className="font-semibold text-[#18211C]">{registeredWorker.name}</span>. Your personal work ledger is ready.
          </p>

          <div className="mt-6 rounded-xl bg-[#F7F6F2] p-4 text-left text-sm space-y-1.5">
            <p>
              <span className="text-[#5A675F]">Phone:</span>{' '}
              <span className="font-semibold tabular-nums">{registeredWorker.phone}</span>
            </p>
            <p>
              <span className="text-[#5A675F]">Work Type:</span>{' '}
              <span className="font-semibold">{registeredWorker.workType}</span>
            </p>
            <p>
              <span className="text-[#5A675F]">Default Daily Wage:</span>{' '}
              <span className="font-semibold tabular-nums">₹{registeredWorker.dailyWage}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSuccess(registeredWorker)}
            className="mt-6 w-full min-h-[48px] rounded-xl bg-[#14532D] px-6 py-3 text-base font-semibold text-white hover:bg-[#0F3F22] transition-colors cursor-pointer"
          >
            Open My Worker Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#47554C] hover:text-[#14532D] cursor-pointer mb-6 min-h-[44px]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Home</span>
      </button>

      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2 rounded-xl bg-[#F0EFE9] p-1">
          <button
            type="button"
            onClick={() => {
              setError(null);
              onNavigate('register');
            }}
            className={`flex-1 min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-white text-[#14532D] shadow-xs'
                : 'text-[#47554C] hover:text-[#18211C]'
            }`}
          >
            Worker Registration
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              onNavigate('login');
            }}
            className={`flex-1 min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-white text-[#14532D] shadow-xs'
                : 'text-[#47554C] hover:text-[#18211C]'
            }`}
          >
            Worker Login
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}

        {mode === 'register' ? (
          <form onSubmit={handleRegister} className="mt-6 space-y-5" noValidate>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#18211C]">
                Create Your Worker Profile
              </h1>
              <p className="mt-1 text-sm text-[#47554C]">
                Takes less than a minute. Your records stay linked to your mobile number.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-semibold text-[#18211C]">
                  Full Name *
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Ramesh Gowda"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2.5 text-base focus:border-[#14532D] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-sm font-semibold text-[#18211C]">
                  10-Digit Mobile Number *
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="e.g., 9876543210"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2.5 text-base tabular-nums focus:border-[#14532D] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-work" className="block text-sm font-semibold text-[#18211C]">
                  Work Type *
                </label>
                <select
                  id="reg-work"
                  value={workType}
                  onChange={(e) => setWorkType(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] bg-white px-3.5 py-2.5 text-base focus:border-[#14532D] focus:outline-none"
                >
                  {WORK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-lang" className="block text-sm font-semibold text-[#18211C]">
                  Preferred Language *
                </label>
                <select
                  id="reg-lang"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] bg-white px-3.5 py-2.5 text-base focus:border-[#14532D] focus:outline-none"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-wage" className="block text-sm font-semibold text-[#18211C]">
                  Typical Daily Wage (₹) *
                </label>
                <input
                  id="reg-wage"
                  type="number"
                  min={50}
                  max={100000}
                  required
                  value={dailyWage}
                  onChange={(e) => setDailyWage(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2.5 text-base tabular-nums focus:border-[#14532D] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-location" className="block text-sm font-semibold text-[#18211C]">
                  City or Village (Optional)
                </label>
                <input
                  id="reg-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Bengaluru, Karnataka"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2.5 text-base focus:border-[#14532D] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-[#C2410C] px-6 py-3 text-base font-semibold text-white hover:bg-[#9A3412] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? 'Saving Profile...' : 'Register & Create My Ledger'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="mt-6 space-y-5" noValidate>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#18211C]">Worker Login</h1>
              <p className="mt-1 text-sm text-[#47554C]">
                Hackathon demo identification: enter your registered 10-digit mobile number to open your records.
              </p>
            </div>

            <div>
              <label htmlFor="login-phone" className="block text-sm font-semibold text-[#18211C]">
                Registered Mobile Number
              </label>
              <div className="relative mt-1.5">
                <Phone className="h-5 w-5 text-[#5A675F] absolute left-3.5 top-3.5" aria-hidden="true" />
                <input
                  id="login-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={loginPhone}
                  onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="w-full min-h-[48px] rounded-xl border border-[#D8D4CB] pl-11 pr-4 py-2.5 text-base tabular-nums focus:border-[#14532D] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-[#14532D] px-6 py-3 text-base font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? 'Opening Dashboard...' : 'Open My Records'}
            </button>

            <div className="pt-4 border-t border-[#EFECE6]">
              <p className="text-xs text-[#5A675F] mb-3">
                Evaluating for the hackathon? Load a pre-populated sample electrician profile (saved in the database so you can add jobs, workdays, and payments).
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={handleDemoLogin}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8D4CB] bg-[#F7F6F2] px-4 py-2.5 text-sm font-semibold text-[#18211C] hover:bg-[#EFECE6] transition-colors cursor-pointer"
              >
                <UserCheck className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
                <span>Try Demo Worker Profile (Ramesh Gowda)</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
