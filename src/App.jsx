import { useCallback, useMemo, useState } from 'react';
import { AuthView } from './components/auth/AuthView';
import { Dashboard } from './components/dashboard/Dashboard';
import { JournalView } from './components/journal/JournalView';
import { Sidebar } from './components/layout/Sidebar';
import { ReportView } from './components/reports/ReportView';
import { SettingsView } from './components/settings/SettingsView';
import { SkillTreeView } from './components/tree/SkillTreeView';
import { useAuthSession } from './hooks/useAuthSession';
import { useCategoryPreferences } from './hooks/useCategoryPreferences';
import { useJournalAnalysis } from './hooks/useJournalAnalysis';
import { loadData, saveData } from './services/storage';
import { isSupabaseConfigured } from './services/supabaseClient';
import { getDashboardStats, getTimeStructure } from './utils/treeAnalytics';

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

  const dashboardStats = useMemo(
    () => getDashboardStats(data.nodes, data.entries),
    [data.nodes, data.entries],
  );
  const pieData = useMemo(
    () => getTimeStructure(data.nodes, data.entries),
    [data.nodes, data.entries],
  );
  const {
    acceptNode,
    preferenceStatus,
    preferenceTargets,
    rememberPreference,
  } = useCategoryPreferences({ data, persist, session });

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
            stats={dashboardStats}
            pieData={pieData}
            journalText={journalText}
            setJournalText={setJournalText}
            onSubmit={handleJournalSubmit}
            analyzing={analyzing}
            analysisError={analysisError}
            lastAnalysis={lastAnalysis}
            onAcceptPendingNode={acceptNode}
            onRememberPreference={rememberPreference}
            preferenceStatus={preferenceStatus}
            preferenceTargets={preferenceTargets}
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
        {view === 'tree' && (
          <SkillTreeView
            entries={data.entries}
            nodes={data.nodes}
            onAcceptPendingNode={acceptNode}
            onRememberPreference={rememberPreference}
            preferenceStatus={preferenceStatus}
            preferenceTargets={preferenceTargets}
          />
        )}
        {view === 'report' && (
          <ReportView entries={data.entries} nodes={data.nodes} />
        )}
        {view === 'settings' && (
          <SettingsView />
        )}
      </main>
    </div>
  );
}
