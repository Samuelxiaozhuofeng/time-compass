import { useCallback, useEffect, useState } from 'react';
import { getCurrentSession } from '../services/authService';
import { isSupabaseConfigured } from '../services/supabaseClient';

export function useAuthSession() {
  const [sessionReady, setSessionReady] = useState(!isSupabaseConfigured);
  const [session, setSession] = useState(null);

  const refreshSession = useCallback(async () => {
    const nextSession = await getCurrentSession();
    setSession(nextSession);
    setSessionReady(true);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let cancelled = false;

    const loadSession = async () => {
      try {
        const nextSession = await getCurrentSession();
        if (!cancelled) {
          setSession(nextSession);
        }
      } finally {
        if (!cancelled) {
          setSessionReady(true);
        }
      }
    };

    loadSession();

    return () => {
      cancelled = true;
    };
  }, []);

  return {
    refreshSession,
    session,
    sessionReady,
  };
}
