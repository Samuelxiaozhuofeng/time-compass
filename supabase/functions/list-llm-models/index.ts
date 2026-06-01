import { corsHeaders, createJsonResponse } from '../_shared/cors.ts';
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

    const { api_base_url: apiBaseUrl, api_key: apiKey } = await request.json();
    if (!apiBaseUrl || !apiKey) {
      return createJsonResponse({ error: 'api_base_url and api_key are required.' }, 400);
    }

    const safeBaseUrl = validateApiBaseUrl(apiBaseUrl);
    const response = await fetch(`${safeBaseUrl}/models`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      return createJsonResponse({ error: `Model list request failed with ${response.status}.` }, response.status);
    }

    const json = await response.json();
    const models = Array.isArray(json.data)
      ? json.data.map((model: { id?: string }) => model.id).filter(Boolean)
      : [];

    return createJsonResponse({ models });
  } catch (error) {
    return createJsonResponse({ error: error instanceof Error ? error.message : 'Unknown error.' }, 500);
  }
});
