import { useState, type FormEvent } from 'react';
import { CheckCircle2, LogOut, User, Volume2, VolumeX } from 'lucide-react';
import { LANGUAGES, WORK_CATEGORIES } from '../i18n/translations';
import { api } from '../services/api';
import type { LanguageCode, Worker } from '../types/shramsetu';

interface ProfilePageProps {
  worker: Worker;
  muted: boolean;
  onToggleMute: () => void;
  onWorkerUpdated: (worker: Worker) => void;
  onLogout: () => void;
}

export function ProfilePage({
  worker,
  muted,
  onToggleMute,
  onWorkerUpdated,
  onLogout,
}: ProfilePageProps) {
  const [name, setName] = useState(worker.name);
  const [workType, setWorkType] = useState(worker.workType);
  const [language, setLanguage] = useState<LanguageCode>(worker.language);
  const [dailyWage, setDailyWage] = useState(String(worker.dailyWage));
  const [location, setLocation] = useState(worker.location || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    const wageNum = Number(dailyWage);
    if (!Number.isFinite(wageNum) || wageNum < 50) {
      setError('Daily wage must be at least ₹50.');
      return;
    }

    setSaving(true);
    try {
      const updated = await api.updateWorker(worker.id, {
        name: name.trim(),
        workType,
        language,
        dailyWage: wageNum,
        location: location.trim() || undefined,
      });
      onWorkerUpdated(updated);
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 pb-24 md:pb-12 space-y-6">
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EFECE6]">
          <div className="flex items-center gap-3">
            <User className="h-7 w-7 text-[#14532D]" aria-hidden="true" />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#18211C]">Worker Profile</h1>
              <p className="text-sm text-[#5A675F] tabular-nums">Mobile: {worker.phone}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#D8D4CB] px-4 py-2 text-sm font-semibold text-[#18211C] hover:bg-[#F7F6F2] cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Switch Worker / Logout</span>
          </button>
        </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 text-sm text-[#991B1B]">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-4 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] p-4 flex items-center gap-2 text-sm text-[#14532D]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span className="font-semibold">{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#18211C]">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#18211C]">Primary Work Type *</label>
              <select
                value={workType}
                onChange={(e) => setWorkType(e.target.value)}
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] bg-white px-3.5 py-2 text-base"
              >
                {WORK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#18211C]">Preferred Language *</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] bg-white px-3.5 py-2 text-base"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#18211C]">Default Daily Wage (₹) *</label>
              <input
                type="number"
                required
                min={50}
                value={dailyWage}
                onChange={(e) => setDailyWage(e.target.value)}
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#18211C]">Location (Optional)</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or village"
              className="mt-1.5 w-full min-h-[46px] rounded-xl border border-[#D8D4CB] px-3.5 py-2 text-base"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[46px] inline-flex items-center gap-2 rounded-xl border border-[#D8D4CB] px-4 py-2 text-sm font-semibold text-[#18211C] hover:bg-[#F7F6F2] cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4 text-[#5A675F]" /> : <Volume2 className="h-4 w-4 text-[#14532D]" />}
              <span>{muted ? 'Voice Responses Muted (Tap to Unmute)' : 'Voice Responses Enabled (Tap to Mute)'}</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] rounded-xl bg-[#14532D] px-6 py-3 text-base font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
