import { supabase } from './supabaseClient';
import { getFunctionErrorMessage } from './functionErrors';

export async function analyzeLog(rawText) {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.functions.invoke('analyze-log', {
    body: {
      raw_text: rawText,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  });

  if (error) {
    throw new Error(await getFunctionErrorMessage(error));
  }

  return toLocalAnalysis(data.activities || []);
}

function toLocalAnalysis(activities) {
  return {
    classified: activities.map((activity, index) => ({
      lineId: `${activity.primary_category_path.join('/')}-${index}`,
      lineName: activity.primary_category_path.at(-1) || activity.activity,
      nodeId: `${activity.primary_category_path.join('/')}-${index}`,
      nodeName: activity.primary_category_path.at(-1) || activity.activity,
      nodePath: activity.primary_category_path,
      nodeStatus: activity.primary_category_status || 'pending',
      color: '#0057FF',
      minutes: activity.minutes,
      minutesEstimationType: activity.minutes_estimation_type,
      quality: activity.quality,
      expAwarded: activity.exp_awarded,
      tags: activity.tags || [],
      confidence: activity.confidence,
    })),
    pendingNodes: activities
      .filter((activity) => activity.primary_category_status === 'pending')
      .map((activity) => ({
        path: activity.primary_category_path,
        reason: '模型返回了新的分类路径，等待确认。',
      })),
    insight: null,
  };
}
