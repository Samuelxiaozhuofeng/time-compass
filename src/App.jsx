import { useCallback, useMemo, useState } from 'react';
import { AuthView } from './components/auth/AuthView';
import { Dashboard } from './components/dashboard/Dashboard';
import { JournalView } from './components/journal/JournalView';
import { LinesView } from './components/lines/LinesView';
import { Sidebar } from './components/layout/Sidebar';
import { ReportView } from './components/reports/ReportView';
import { SettingsView } from './components/settings/SettingsView';
import { useAuthSession } from './hooks/useAuthSession';
import { useJournalAnalysis } from './hooks/useJournalAnalysis';
import { loadData, saveData } from './services/storage';
import { isSupabaseConfigured } from './services/supabaseClient';
import { getTimeStructure, getWeeklyDensity } from './utils/analytics';

export default function App() {
  const [view, setView] = useState('dashboard');
  const [data, setData] = useState(loadData);
  const [journalText, setJournalText] = useState('');
  const { refreshSession, session, sessionReady } = useAuthSession();

  const persist = useCallback((newData) => {
    setData(newData);
    saveData(newData);
  }, []);
  const { analysisError, analyzing, lastAnalysis, submitJournal } = useJournalAnalysis({ data, persist, session });

  const handleJournalSubmit = useCallback(() => {
    submitJournal(journalText, () => setJournalText(''));
  }, [journalText, submitJournal]);

  const radarData = useMemo(
    () => getWeeklyDensity(data.lines, data.entries),
    [data.lines, data.entries],
  );
  const pieData = useMemo(
    () => getTimeStructure(data.entries),
    [data.entries],
  );

  if (!sessionReady) {
    return <main className="auth-shell">载入中...</main>;
  }

  if (isSupabaseConfigured && !session) {
    return <AuthView onAuthenticated={refreshSession} />;
  }

  return (
    <div className="app">
      <Sidebar view={view} onNavigate={setView} />
      <main className="main">
        {view === 'dashboard' && (
          <Dashboard
            radarData={radarData}
            pieData={pieData}
            journalText={journalText}
            setJournalText={setJournalText}
            onSubmit={handleJournalSubmit}
            analyzing={analyzing}
            analysisError={analysisError}
            lastAnalysis={lastAnalysis}
          />
        )}
        {view === 'journal' && (
          <JournalView
            entries={data.entries}
            journalText={journalText}
            setJournalText={setJournalText}
            onSubmit={handleJournalSubmit}
            analyzing={analyzing}
            analysisError={analysisError}
            lastAnalysis={lastAnalysis}
          />
        )}
        {view === 'lines' && (
          <LinesView lines={data.lines} />
        )}
        {view === 'report' && (
          <ReportView entries={data.entries} lines={data.lines} />
        )}
        {view === 'settings' && (
          <SettingsView />
        )}
      </main>
    </div>
  );
}
