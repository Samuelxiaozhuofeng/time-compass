import { supabase } from './supabaseClient';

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
    throw new Error(error.message);
  }

  return toLocalAnalysis(data.activities || []);
}

function toLocalAnalysis(activities) {
  return {
    classified: activities.map((activity, index) => ({
      lineId: `${activity.primary_category_path.join('/')}-${index}`,
      lineName: activity.primary_category_path.at(-1) || activity.activity,
      color: '#0057FF',
      minutes: activity.minutes,
      tags: activity.tags || [],
    })),
    insight: null,
  };
}
