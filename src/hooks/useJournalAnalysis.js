import { useCallback, useState } from 'react';
import { analyzeLog } from '../services/logService';
import { mockAnalyze } from '../services/mockAi';
import { isSupabaseConfigured } from '../services/supabaseClient';

export function useJournalAnalysis({ data, persist, session }) {
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);
  const [lastAnalysis, setLastAnalysis] = useState(null);

  const submitJournal = useCallback((journalText, onComplete) => {
    if (!journalText.trim()) {
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);

    window.setTimeout(() => {
      runAnalysis({ data, journalText, session })
        .then((result) => {
          const today = new Date().toISOString().split('T')[0];
          const newEntries = {
            ...data.entries,
            [today]: [
              ...(data.entries[today] || []),
              {
                id: Date.now(),
                text: journalText,
                analysis: result,
                timestamp: new Date().toISOString(),
              },
            ],
          };

          setLastAnalysis(result);
          persist({ ...data, entries: newEntries });
          onComplete();
        })
        .catch((error) => {
          setAnalysisError(error.message);
        })
        .finally(() => {
          setAnalyzing(false);
        });
    }, 800);
  }, [data, persist, session]);

  return {
    analysisError,
    analyzing,
    lastAnalysis,
    submitJournal,
  };
}

async function runAnalysis({ data, journalText, session }) {
  if (isSupabaseConfigured && session) {
    return analyzeLog(journalText);
  }

  return mockAnalyze(journalText, data.preferences);
}
