import { useCallback, useMemo, useState } from 'react';
import { saveCategoryPreference } from '../services/categoryPreferenceService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import {
  acceptPendingNode,
  applyCategoryPreference,
  buildPreferencePattern,
  getPreferenceTargets,
} from '../utils/categoryPreferences';

export function useCategoryPreferences({ data, persist, session }) {
  const [preferenceStatus, setPreferenceStatus] = useState(null);
  const preferenceTargets = useMemo(
    () => getPreferenceTargets(data.nodes),
    [data.nodes],
  );

  const acceptNode = useCallback((node) => {
    persist(acceptPendingNode(data, node));
    setPreferenceStatus({ type: 'success', text: `已接受「${node.name}」。` });
  }, [data, persist]);

  const rememberPreference = useCallback(async ({ sourceNode, targetNode, note }) => {
    const pattern = buildPreferencePattern({ sourceNode, targetNode, note });
    persist(applyCategoryPreference(data, { sourceNode, targetNode, pattern }));
    setPreferenceStatus({ type: 'success', text: `已记住：${sourceNode.name} → ${targetNode.name}` });

    if (isSupabaseConfigured && session) {
      try {
        await saveCategoryPreference({ pattern });
      } catch (error) {
        setPreferenceStatus({ type: 'error', text: `本地已保存；云端规则保存失败：${error.message}` });
      }
    }
  }, [data, persist, session]);

  return {
    acceptNode,
    preferenceStatus,
    preferenceTargets,
    rememberPreference,
  };
}
