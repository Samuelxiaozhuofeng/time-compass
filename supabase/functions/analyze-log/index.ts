import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.106.2';
import { corsHeaders, createJsonResponse } from '../_shared/cors.ts';
import { decryptText } from '../_shared/encryption.ts';
import { buildAnalyzePrompt, parseLlmJson, SYSTEM_PROMPT } from '../_shared/llm.ts';

const QUALITY_MULTIPLIERS: Record<string, number> = {
  deep: 1.5,
  normal: 1,
  fragmented: 0.75,
  passive: 0.5,
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authorization = request.headers.get('Authorization');
    if (!authorization) {
      return createJsonResponse({ error: 'Authorization header is required.' }, 401);
    }

    const { raw_text: rawText } = await request.json();
    if (!rawText || typeof rawText !== 'string') {
      return createJsonResponse({ error: 'raw_text is required.' }, 400);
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

    const userId = userData.user.id;
    const { data: settings, error: settingsError } = await supabase
      .from('llm_settings')
      .select('api_base_url, api_key_encrypted, model')
      .eq('user_id', userId)
      .single();

    if (settingsError || !settings) {
      return createJsonResponse({ error: 'LLM settings are missing.' }, 400);
    }

    const { data: logEntry, error: logError } = await supabase
      .from('log_entries')
      .insert({
        user_id: userId,
        raw_text: rawText,
        analysis_status: 'pending',
      })
      .select('id')
      .single();

    if (logError || !logEntry) {
      return createJsonResponse({ error: logError?.message || 'Failed to create log entry.' }, 400);
    }

    const apiKey = await decryptText(settings.api_key_encrypted, encryptionSecret);
    const preferences = await getCategoryPreferences(supabase, userId);
    const llmResponse = await fetch(`${settings.api_base_url}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model: settings.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: buildAnalyzePrompt(rawText, preferences) },
        ],
        temperature: 0.1,
        response_format: { type: 'json_object' },
      }),
    });

    if (!llmResponse.ok) {
      await markLogFailed(supabase, logEntry.id, `LLM request failed with ${llmResponse.status}.`);
      return createJsonResponse({ error: `LLM request failed with ${llmResponse.status}.` }, 502);
    }

    const llmJson = await llmResponse.json();
    const content = llmJson.choices?.[0]?.message?.content;
    try {
      const parsed = parseLlmJson(content);
      const activities = normalizeActivities(parsed);

      await persistActivities(supabase, userId, logEntry.id, activities);
      await supabase
        .from('log_entries')
        .update({
          analysis_status: 'succeeded',
          llm_raw_response: llmJson,
        })
        .eq('id', logEntry.id);

      return createJsonResponse({
        log_entry_id: logEntry.id,
        activities,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to parse LLM response.';
      await markLogFailed(supabase, logEntry.id, message);
      return createJsonResponse({ error: message }, 422);
    }
  } catch (error) {
    return createJsonResponse({ error: error instanceof Error ? error.message : 'Unknown error.' }, 500);
  }
});

async function markLogFailed(supabase: ReturnType<typeof createClient>, logEntryId: string, message: string) {
  await supabase
    .from('log_entries')
    .update({
      analysis_status: 'failed',
      analysis_error: message,
    })
    .eq('id', logEntryId);
}

async function getCategoryPreferences(supabase: ReturnType<typeof createClient>, userId: string) {
  const { data, error } = await supabase
    .from('category_preferences')
    .select('pattern')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    throw new Error(`Failed to read category preferences: ${error.message}`);
  }

  return (data || []).map((item) => item.pattern);
}

function normalizeActivities(parsed: unknown) {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { activities?: unknown }).activities)) {
    throw new Error('LLM JSON does not include activities.');
  }

  return (parsed as { activities: Array<Record<string, unknown>> }).activities.map((activity) => {
    const quality = String(activity.quality || 'normal');
    const minutes = Number(activity.minutes || 25);
    const multiplier = QUALITY_MULTIPLIERS[quality] || 1;

    return {
      activity: String(activity.activity || '未命名活动'),
      minutes,
      minutes_estimation_type: activity.minutes_estimation_type === 'explicit' ? 'explicit' : 'inferred',
      quality,
      quality_multiplier: multiplier,
      exp_awarded: minutes * multiplier,
      primary_category_path: Array.isArray(activity.primary_category_path)
        ? activity.primary_category_path.map(String)
        : ['生活', '未确认活动'],
      tags: Array.isArray(activity.tags) ? activity.tags.map(String) : [],
      confidence: Number(activity.confidence || 0.5),
    };
  });
}

async function persistActivities(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  logEntryId: string,
  activities: ReturnType<typeof normalizeActivities>,
) {
  for (const activity of activities) {
    const nodeId = await ensureCategoryPath(supabase, userId, activity.primary_category_path);
    const { data: atomicActivity, error } = await supabase
      .from('atomic_activities')
      .insert({
        user_id: userId,
        log_entry_id: logEntryId,
        primary_category_node_id: nodeId,
        activity_description: activity.activity,
        minutes: activity.minutes,
        minutes_estimation_type: activity.minutes_estimation_type,
        quality: activity.quality,
        quality_multiplier: activity.quality_multiplier,
        exp_awarded: activity.exp_awarded,
        confidence: activity.confidence,
        activity_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (error || !atomicActivity) {
      throw new Error(error?.message || 'Failed to persist activity.');
    }

    if (activity.tags.length > 0) {
      await supabase.from('activity_tags').insert(
        activity.tags.map((tag) => ({
          user_id: userId,
          atomic_activity_id: atomicActivity.id,
          tag,
        })),
      );
    }
  }
}

async function ensureCategoryPath(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  path: string[],
): Promise<string> {
  let parentId: string | null = null;
  let nodeId: string | null = null;

  for (const [index, name] of path.entries()) {
    const level = index + 1;
    const query = supabase
      .from('category_nodes')
      .select('id')
      .eq('user_id', userId)
      .eq('name', name);
    const { data: existing } = await (parentId
      ? query.eq('parent_id', parentId)
      : query.is('parent_id', null)
    ).maybeSingle();

    if (existing) {
      parentId = existing.id;
      nodeId = existing.id;
      continue;
    }

    const { data: created, error } = await supabase
      .from('category_nodes')
      .insert({
        user_id: userId,
        parent_id: parentId,
        name,
        level,
        status: level === 1 ? 'system' : 'pending',
      })
      .select('id')
      .single();

    if (error || !created) {
      throw new Error(error?.message || 'Failed to create category node.');
    }

    parentId = created.id;
    nodeId = created.id;
  }

  if (!nodeId) {
    throw new Error('Category path is empty.');
  }

  return nodeId;
}
