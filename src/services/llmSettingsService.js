import { supabase } from './supabaseClient';
import { getFunctionErrorMessage } from './functionErrors';

export async function listLlmModels({ apiBaseUrl, apiKey }) {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.functions.invoke('list-llm-models', {
    body: {
      api_base_url: apiBaseUrl,
      api_key: apiKey,
    },
  });

  if (error) {
    throw new Error(await getFunctionErrorMessage(error));
  }

  return data.models || [];
}

export async function saveLlmSettings({ apiBaseUrl, apiKey, model }) {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.functions.invoke('save-llm-settings', {
    body: {
      api_base_url: apiBaseUrl,
      api_key: apiKey,
      model,
    },
  });

  if (error) {
    throw new Error(await getFunctionErrorMessage(error));
  }

  return data;
}
