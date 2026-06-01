import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.106.2';
import { corsHeaders, createJsonResponse } from '../_shared/cors.ts';
import { encryptText } from '../_shared/encryption.ts';
import { validateApiBaseUrl } from '../_shared/api-url.ts';

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authorization = request.headers.get('Authorization');
    if (!authorization) {
      return createJsonResponse({ error: 'Authorization header is required.' }, 401);
    }

    const { api_base_url: apiBaseUrl, api_key: apiKey, model } = await request.json();
    if (!apiBaseUrl || !apiKey || !model) {
      return createJsonResponse({ error: 'api_base_url, api_key, and model are required.' }, 400);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const encryptionSecret = Deno.env.get('LLM_SETTINGS_ENCRYPTION_SECRET');
    if (!supabaseUrl || !supabaseAnonKey || !encryptionSecret) {
      return createJsonResponse({ error: 'Supabase function environment is not configured.' }, 500);
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      return createJsonResponse({ error: 'Invalid session.' }, 401);
    }

    const safeBaseUrl = validateApiBaseUrl(apiBaseUrl);
    const encryptedApiKey = await encryptText(apiKey, encryptionSecret);
    const { error } = await supabase
      .from('llm_settings')
      .upsert({
        user_id: userData.user.id,
        api_base_url: safeBaseUrl,
        api_key_encrypted: encryptedApiKey,
        model,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });

    if (error) {
      return createJsonResponse({ error: error.message }, 400);
    }

    return createJsonResponse({ ok: true });
  } catch (error) {
    return createJsonResponse({ error: error instanceof Error ? error.message : 'Unknown error.' }, 500);
  }
});
