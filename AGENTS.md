# TimeCompass Agent Handoff

This file is the repo-level operating guide for future agents working on TimeCompass.

## Language

- Default response language: Chinese.
- Keep implementation notes concise and source-grounded.

## Security Rules

- Do not commit access tokens, API keys, service role keys, or user LLM keys.
- Do not write Vercel or Supabase access tokens into this file, `.env`, code, migrations, or docs.
- Use environment variables at command time:

```bash
export SUPABASE_ACCESS_TOKEN="..."
export VERCEL_TOKEN="..."
```

- Existing production tokens were provided in chat by the user, not stored in the repo. If a later agent needs them, ask the user or retrieve them from the secure runtime/context, then pass them only as environment variables.
- `VITE_SUPABASE_ANON_KEY` is intentionally public and configured in Vercel. Do not use service role keys in frontend code.
- User-provided LLM API keys must only pass through Edge Functions and be stored encrypted in `llm_settings.api_key_encrypted`.

## Current Deployment

### Vercel

- Project: `aa38521z-7666s-projects/time-compass`
- Production URL: https://time-compass-chi.vercel.app
- GitHub repo connected by Vercel CLI.
- Production environment variables already set:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

Useful commands:

```bash
VERCEL_TOKEN="$VERCEL_TOKEN" npx vercel env ls --scope aa38521z-7666s-projects --token "$VERCEL_TOKEN"
VERCEL_TOKEN="$VERCEL_TOKEN" npx vercel deploy --prod --yes --scope aa38521z-7666s-projects --token "$VERCEL_TOKEN"
```

### Supabase

- Project name: `time-compass`
- Project ref: `hbbuevjqyigroxukqgtg`
- Region: `ap-northeast-1`
- Dashboard: https://supabase.com/dashboard/project/hbbuevjqyigroxukqgtg
- `supabase/config.toml` is linked to this project locally.
- Database migration has been pushed.
- `LLM_SETTINGS_ENCRYPTION_SECRET` has been set as a Supabase Function secret.
- Active Edge Functions:
  - `list-llm-models`
  - `save-llm-settings`
  - `analyze-log`

Useful commands:

```bash
SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN" npx supabase projects list
SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN" npx supabase db push --yes
SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN" npx supabase functions list --project-ref hbbuevjqyigroxukqgtg
SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN" npx supabase functions deploy list-llm-models --project-ref hbbuevjqyigroxukqgtg
SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN" npx supabase functions deploy save-llm-settings --project-ref hbbuevjqyigroxukqgtg
SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN" npx supabase functions deploy analyze-log --project-ref hbbuevjqyigroxukqgtg
```

## Current Architecture

Frontend:

```text
src/
  App.jsx
  components/
    auth/
    dashboard/
    journal/
    layout/
    lines/
    reports/
    settings/
    shared/
  constants/
  hooks/
  services/
  styles/
  utils/
```

Important frontend files:

- `src/App.jsx`: app composition and view switching.
- `src/hooks/useAuthSession.js`: Supabase auth session loading.
- `src/hooks/useJournalAnalysis.js`: mock-vs-real log analysis routing.
- `src/services/supabaseClient.js`: frontend Supabase client.
- `src/services/authService.js`: email auth helpers.
- `src/services/llmSettingsService.js`: Settings page Edge Function calls.
- `src/services/logService.js`: `analyze-log` frontend adapter.
- `src/services/mockAi.js`: local fallback analyzer when Supabase is not configured.
- `src/components/settings/SettingsView.jsx`: OpenAI-compatible API URL/key/model setup UI.

Supabase:

```text
supabase/
  config.toml
  migrations/
    202606010001_initial_schema.sql
  functions/
    _shared/
      api-url.ts
      cors.ts
      encryption.ts
      llm.ts
    list-llm-models/
    save-llm-settings/
    analyze-log/
```

## Database State

Initial migration includes:

- `profiles`
- `llm_settings`
- `category_nodes`
- `log_entries`
- `atomic_activities`
- `activity_tags`
- `exp_history`
- `category_preferences`
- `achievements`
- `weekly_reports`
- RLS policies for user-owned data
- `handle_new_user()` trigger to create:
  - profile row
  - root node
  - four system first-level categories: 工作 / 学习 / 生活 / 健康

## Verification Commands

Run before handing off:

```bash
npm run lint
npm run build
curl -I https://time-compass-chi.vercel.app
SUPABASE_ACCESS_TOKEN="$SUPABASE_ACCESS_TOKEN" npx supabase functions list --project-ref hbbuevjqyigroxukqgtg
```

Known current result:

- `npm run lint`: passes.
- `npm run build`: passes.
- Vite warns that the JS chunk is larger than 500KB. This is expected for now because Recharts and Supabase SDK are in the main bundle.
- Production URL returns HTTP 200.
- All three Supabase functions are active.

## Current Known Gaps

1. Supabase Auth site URL / redirect URLs need precise remote configuration.
   - A previous `supabase config push` showed a large Auth diff that would also change MFA/email confirmation defaults.
   - Do not blindly push the full auth config unless the user approves those changes.
   - Prefer a precise dashboard/API update for redirect URLs only.

2. `analyze-log` is a first working version, not final production logic.
   - Needs JSON schema validation.
   - Needs stronger LLM response validation.
   - Needs proper `pending_nodes` response.
   - Needs `exp_history` writes.
   - Needs node total/peak EXP updates.
   - Needs better category path matching and merge handling.

3. Settings page can save model config, but does not yet load/display existing saved settings.

4. No full E2E browser test has been completed yet:
   - register/login
   - save OpenAI-compatible model config
   - submit a log
   - verify database writes

5. `src/styles/components.css` is large.
   - Do not keep adding all new UI styles there.
   - Split by feature as UI grows.

6. Bundle size is above 500KB.
   - Consider lazy-loading chart-heavy views and Supabase-auth-only flows.

## Development Rules

- Keep files single-responsibility.
- Do not add new behavior directly into `App.jsx`.
- Prefer:
  - `components/` for UI
  - `hooks/` for React state workflows
  - `services/` for Supabase/API calls
  - `utils/` for pure calculations
  - `supabase/functions/_shared/` for reusable Edge Function helpers
- Keep `App.jsx` under 120 lines if possible.
- Keep individual functions under 50 LOC when practical.
- Do not swallow errors. Show visible frontend errors or return explicit JSON errors from Edge Functions.
- Do not start long-lived dev servers for verification unless the user explicitly asks.

## Next Recommended Tasks

1. Configure Supabase Auth redirect URLs precisely for production.
2. Add E2E smoke test path:
   - login/register
   - save model settings
   - list models
   - analyze one log
3. Harden `analyze-log`:
   - schema validation
   - pending node output
   - EXP history writes
   - node EXP updates
4. Implement pending node UI:
   - accept
   - rename
   - merge
5. Add saved settings readback.
6. Split chart/Supabase-heavy routes with lazy loading to reduce bundle size.

## Token Handling for Future Agents

The user may provide fresh tokens in chat. Use them like this:

```bash
SUPABASE_ACCESS_TOKEN="provided-token" npx supabase projects list
VERCEL_TOKEN="provided-token" npx vercel whoami --token "$VERCEL_TOKEN"
```

Never put the actual token values into committed files.
