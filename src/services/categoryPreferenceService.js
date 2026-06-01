import { supabase } from './supabaseClient';

export async function saveCategoryPreference({ pattern }) {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    throw new Error(userError?.message || 'User session is missing.');
  }

  const { error } = await supabase
    .from('category_preferences')
    .insert({
      user_id: userData.user.id,
      pattern,
    });

  if (error) {
    throw new Error(error.message);
  }
}
