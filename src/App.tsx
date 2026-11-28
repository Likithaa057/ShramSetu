import { useCallback, useEffect, useState } from 'react';
import { Navbar, WorkspaceToolbar } from './components/Navbar';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { JobRecordingPage } from './pages/JobRecordingPage';
import { PaymentTrackingPage } from './pages/PaymentTrackingPage';
import { ProfilePage } from './pages/ProfilePage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import { WageSummaryPage } from './pages/WageSummaryPage';
import { WorkHistoryPage } from './pages/WorkHistoryPage';
import { WorkdayTrackingPage } from './pages/WorkdayTrackingPage';
import { api } from './services/api';
import { stopSpeaking } from './services/speech';
import type { AppPage, LanguageCode, Worker, WorkerDashboard } from './types/shramsetu';

export default function App() {
  const [page, setPage] = useState<AppPage>('home');
  const [language, setLanguage] = useState<LanguageCode>('en-IN');
  const [muted, setMuted] = useState(false);

  const [worker, setWorker] = useState<Worker | null>(null);
  const [dashboard, setDashboard] = useState<WorkerDashboard | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);

  const refreshDashboard = useCallback(async (workerId?: number) => {
    const id = workerId ?? worker?.id;
    if (!id) return;
    setLoadingDashboard(true);
    try {
      const data = await api.getDashboard(id);
      setDashboard(data);
      setWorker(data.worker);
    } finally {
      setLoadingDashboard(false);
    }
  }, [worker?.id]);

  useEffect(() => {
    if (worker?.id) {
      refreshDashboard(worker.id);
    }
  }, [worker?.id, refreshDashboard]);

  function handleNavigate(nextPage: AppPage) {
    if (!worker && !['home', 'register', 'login'].includes(nextPage)) {
      setPage('login');
      return;
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAuthSuccess(loggedInWorker: Worker) {
    setWorker(loggedInWorker);
    setLanguage(loggedInWorker.language || 'en-IN');
    setPage('dashboard');
    refreshDashboard(loggedInWorker.id);
  }

  function handleToggleMute() {
    setMuted((prev) => {
      const next = !prev;
      if (next) stopSpeaking();
      return next;
    });
  }

  function handleLogout() {
    stopSpeaking();
    setWorker(null);
    setDashboard(null);
    setSelectedJobId(null);
    setPage('home');
  }

  function handleSelectJobForSummary(jobId: number) {
    setSelectedJobId(jobId);
    setPage('wage-summary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const jobs = dashboard?.jobs || [];

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#18211C] flex flex-col">
      <Navbar
        currentPage={page}
        onNavigate={handleNavigate}
        worker={worker}
        language={language}
      />

      {worker && (
        <WorkspaceToolbar
          currentPage={page}
          onNavigate={handleNavigate}
          worker={worker}
          language={language}
          onLanguageChange={setLanguage}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      <main className="flex-1">
        {page === 'home' && (
          <HomePage
            language={language}
            onLanguageChange={setLanguage}
            onNavigate={handleNavigate}
          />
        )}

        {(page === 'register' || page === 'login') && (
          <AuthPage
            mode={page}
            language={language}
            muted={muted}
            onSuccess={handleAuthSuccess}
            onNavigate={handleNavigate}
          />
        )}

        {worker && page === 'dashboard' && (
          <DashboardPage
            dashboard={dashboard}
            loading={loadingDashboard}
            language={language}
            muted={muted}
            onNavigate={handleNavigate}
            onSelectJobForSummary={handleSelectJobForSummary}
          />
        )}

        {worker && page === 'voice' && (
          <VoiceAssistantPage
            worker={worker}
            jobs={jobs}
            language={language}
            muted={muted}
            onLanguageChange={setLanguage}
            onDataUpdated={() => refreshDashboard(worker.id)}
            onNavigate={handleNavigate}
          />
        )}

        {worker && page === 'new-job' && (
          <JobRecordingPage
            worker={worker}
            language={language}
            muted={muted}
            onSaved={() => refreshDashboard(worker.id)}
            onNavigate={handleNavigate}
          />
        )}

        {worker && page === 'workdays' && (
          <WorkdayTrackingPage
            jobs={jobs}
            language={language}
            muted={muted}
            onSaved={() => refreshDashboard(worker.id)}
            onNavigate={handleNavigate}
          />
        )}

        {worker && page === 'payments' && (
          <PaymentTrackingPage
            jobs={jobs}
            language={language}
            muted={muted}
            onSaved={() => refreshDashboard(worker.id)}
            onNavigate={handleNavigate}
          />
        )}

        {worker && page === 'wage-summary' && (
          <WageSummaryPage
            jobs={jobs}
            selectedJobId={selectedJobId}
            onSelectJob={setSelectedJobId}
            language={language}
            muted={muted}
            onNavigate={handleNavigate}
          />
        )}

        {worker && page === 'history' && (
          <WorkHistoryPage
            jobs={jobs}
            onRefresh={() => refreshDashboard(worker.id)}
            onSelectJobForSummary={handleSelectJobForSummary}
            onNavigate={handleNavigate}
          />
        )}

        {worker && page === 'profile' && (
          <ProfilePage
            worker={worker}
            muted={muted}
            onToggleMute={handleToggleMute}
            onWorkerUpdated={(updated) => {
              setWorker(updated);
              setLanguage(updated.language);
              refreshDashboard(updated.id);
            }}
            onLogout={handleLogout}
          />
        )}
      </main>
    </div>
  );
}
