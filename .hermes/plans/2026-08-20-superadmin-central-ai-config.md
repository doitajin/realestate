# Central AI Configuration — Super-Admin Sets the Provider + Key, Used Everywhere

> **Correction to earlier plan:** The previous draft used the plugin's *per-user* key model (`users.aiApiKey`), which is exactly the "every user has their own API key" anti-pattern. For a real-estate portal that is wrong. The architecture below makes the **super admin set ONE central provider + key in Settings**, and that model/key is used everywhere — agents, admins, the property-field generation, and the customer assistant. No per-user keys.

## Goal (restated, corrected)
- Super admin picks the AI **provider** from a dropdown (Google / OpenAI / Anthropic / Mistral / OpenRouter) and enters the **API key** once, in a **Settings** panel (Admin area).
- That single central provider + key powers AI across the whole app: property `title`/`shortDescription`/`description` generation, the embedded AI Assistant on property forms, document translation, and the public `/api/ai/assistant` customer chatbot.
- Non-super-admin roles (agent, admin) just *use* AI; they never see or enter keys. Only super_admin (and optionally admin) configures it.
- Flow: super admin configures → one AI model → used everywhere.

## Grounded facts (verified in `@mvriu5/payload-ai@1.6.4`)
1. **Two plugin modes:**
   - *Managed/centralized* — pass `providers: [...]` to `payloadAiPlugin()`. This injects **no** per-user key fields and locks the editor's provider dropdown to the org's choices. Central key comes from the `providers[].apiKey` value (or each provider's `process.env`).
   - *Per-user* — omit `providers`, set `allowUserApiKeys: true`. Injects `aiProvider`/`aiApiKey` onto the user collection. **WRONG for our case — every user could hold a key.**
2. **`providers` is build-time only.** `payloadAiPlugin({ providers })` reads the array once at `buildConfig` time and writes it into `config.admin.custom.payloadAiPlugin.managedProviders`. There is no runtime hook that re-reads a global. → A super-admin **Settings** UI cannot live-change the managed provider without a redeploy *if we rely purely on the plugin's `providers` array*.
3. **Key resolution** (`features/providers/requestContext.js`): `apiKey = managedProvider.apiKey || process.env.<PROVIDER>_API_KEY`. Default model falls back to `process.env.<PROVIDER>_MODEL` or plugin defaults. So the plugin *does* read provider keys from **env vars at request time** even in managed mode — the `apiKey` field in the `providers[]` entry is just a hardcoded alternate.
4. **Client lock** (`components/ai-input/AIInput.js:100`): when `managedProviders` is present, `selectableProviderProfiles` is the org list (no free choice). Good — users can't override the Settings choice.
5. **Codebase precedent:** `src/globals/SiteSettings.ts` already has a **Map** tab with `maps.provider` (dropdown) + `maps.googleMapsApiKey` (text, conditional on provider), editable by `admin`/`super_admin`. This is the exact UI pattern to mirror for AI.

## The architectural fork (must pick one)
Because the plugin's `providers` array is build-time, "super-admin changes the AI provider in a live Settings UI" requires one of:

### Option A — Central config via env vars (recommended, simplest, truly live)
- Add an **AI** tab to `SiteSettings` global: `ai.provider` (dropdown) + `ai.apiKey` (text). **But** do NOT feed it into the plugin's `providers` array. Instead, the *real* source of truth for the running model stays **environment variables**: `AI_PROVIDER` + `AI_API_KEY` (+ optional `AI_MODEL`).
- The `SiteSettings` AI tab is the **documented, auditable** place super admin records/confirms the choice, and an `onInit`/server-side loader reads `process.env.AI_PROVIDER`/`AI_API_KEY` to (re)configure. For the plugin to pick it up live, we map env → plugin at boot, and the env is sourced from the same secret store the deploy uses (e.g. the super admin's env is set from the global via a controlled sync).
- **Trade-off:** env vars are set at deploy/process start, so "change provider in UI" → still needs a reload OR we accept that the global is the *record* and the env is the *live binding* kept in sync by ops. This is honest and matches how `maps` works today (the Google Maps key is also an env-driven global).
- The plugin gets `providers: [ { id, label, provider: env.AI_PROVIDER, apiKey: env.AI_API_KEY, models, defaultModel } ]` at boot → centralized, no per-user keys, dropdown locked.

### Option B — Central config in DB global, fed to plugin via `config.admin.custom` override
- Store provider + key in `site-settings` (DB). On each request where AI is used, read the global and inject the resolved provider into `req.payload`/a server-side cache that the AI endpoints read instead of the plugin's baked-in managed providers.
- This requires **bypassing** the plugin's managed-provider path: either (a) run the plugin in *per-user* mode but ignore `users.aiApiKey` and instead supply the DB global key to the model loader, or (b) fork the `requestContext` behavior. Heavier, more fragile, more custom code.
- **Trade-off:** true live DB-driven switching, but we fight the plugin.

**Recommendation: Option A.** It matches the existing `maps` pattern (Settings global is the record; env is the live binding), keeps the plugin in its clean centralized mode, has zero per-user keys, and is lowest-risk. The "used everywhere" requirement is satisfied because every AI surface (property generation, assistant panel, customer API) resolves through the same central provider/env.

> If you specifically need the super admin to flip the provider **without any redeploy/restart**, choose Option B. Flag it and I'll plan the DB-fed override.

## Design (Option A)
- **`site-settings` AI tab** (new tab, mirrors Map tab):
  - `ai.provider` — select: `google` (default), `openai`, `anthropic`, `mistral`, `openrouter`. Editable by `super_admin` only (tighten the global's `update` access for this tab or keep `super_admin||admin` and gate the tab by role — see Risks).
  - `ai.apiKey` — text (masked via the plugin's `AIApiKeyField` or a simple text field), conditional on provider, required when provider set.
  - `ai.model` — optional text (advanced) with helper default per provider.
  - Copy: "Central AI provider and key. Used by all AI features (property content generation, assistant, translation, customer chatbot)."
- **`payload.config.ts`** — switch plugin to centralized mode:
  - Remove the per-user injection: keep `allowUserApiKeys: false` (or omit). Do **not** inject `aiProvider`/`aiApiKey` onto `users`. Remove the trailing super-admin-lock plugin that restricted `users.aiProvider`/`aiApiKey` (no longer exists).
  - Add `providers: [ { id: 'org', label: 'Organisation AI', provider: process.env.AI_PROVIDER || 'google', apiKey: process.env.AI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY, models: [...], defaultModel: process.env.AI_MODEL || 'gemini-2.5-flash' } ]`.
  - `generateFields: true`, `aiInput: true`, `translate: true`, `maxOutputTokens`, `maxTokenUsage` unchanged.
- **`.env` / `.env.example`** — replace the per-provider vars with central ones:
  - `AI_PROVIDER=google`
  - `AI_API_KEY=` (the single org key; user-supplied)
  - `AI_MODEL=gemini-2.5-flash`
  - Keep `GOOGLE_GENERATIVE_AI_API_KEY` as the fallback the plugin already reads (optional).
  - Remove dead `ALLOW_USER_AI_KEYS`.
- **`src/app/(frontend)/api/ai/assistant/route.ts`** — currently hardcodes `google(...)` + `GOOGLE_GENERATIVE_AI_API_KEY`. Change to read the central provider/key from env (`AI_PROVIDER`/`AI_API_KEY`/`AI_MODEL`) so the customer chatbot uses the *same* org model as the admin features. This is what makes "used everywhere" true across the custom route.
- **Discoverability (no silent dead-end):** keep the existing `AINotConfiguredNotice` (or a renamed `AINotConfiguredNotice`) but move its trigger to "central `AI_API_KEY` unset" and copy it for super_admin: "No central AI key set in Settings. Add it under Site Settings → AI to enable generation everywhere."

## Phased implementation

### Phase 1 — Add AI tab to Site Settings (the super-admin UI)
**Files:** `src/globals/SiteSettings.ts`, `src/lib/aiSettings.ts` (helper reader).
- Add an **AI** tab with `ai.provider` (dropdown, default `google`), `ai.apiKey` (text, conditional on provider), `ai.model` (optional text).
- Add `beforeChange` validation: if `ai.provider` set, `ai.apiKey` required.
- Helper `getAISettings()` reads `process.env.AI_PROVIDER/AI_API_KEY/AI_MODEL` (single source the app uses at runtime).
**Verify:** `npx tsc --noEmit`, `npm run lint`.

### Phase 2 — Switch plugin to centralized mode (kill per-user keys)
**Files:** `src/payload.config.ts`, `.env.example`, `.env`.
- Remove trailing super-admin-lock plugin (handles `users.aiProvider`/`aiApiKey`).
- Set `allowUserApiKeys: false`; add `providers: [{ id:'org', label:'Organisation AI', provider: env.AI_PROVIDER||'google', apiKey: env.AI_API_KEY||env.GOOGLE_GENERATIVE_AI_API_KEY, models, defaultModel: env.AI_MODEL||'gemini-2.5-flash' }]`.
- Update `.env.example`: `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`; drop `ALLOW_USER_AI_KEYS`.
- `npm run generate:importmap` (re-register client components; `AIApiKeyField` no longer needed on users but AIInput/GenerateField/TranslateDocumentButton/Dashboard remain).
**Verify:** tsc, lint, `npm run build` (ensures no dangling `users.aiProvider`/`aiApiKey` references and build succeeds).

### Phase 3 — Unify the customer assistant route with central config
**Files:** `src/app/(frontend)/api/ai/assistant/route.ts`.
- Replace hardcoded `google()` + `GOOGLE_GENERATIVE_AI_API_KEY` with central env (`AI_PROVIDER`/`AI_API_KEY`/`AI_MODEL`). Lazy-import the matching `@ai-sdk/*` provider so other providers work too. Keep the not-configured 503.
**Verify:** tsc, lint.

### Phase 4 — Dev smoke test (real gate)
1. `npm run dev` → `/admin`.
2. Confirm **Users** edit form no longer has AI Provider / AI API Key fields (per-user keys gone).
3. Open **Site Settings → AI** tab → super admin sees provider dropdown + key field; agent/admin either hidden or read-only per access decision.
4. Open a **property** create/edit form → Generate buttons on `title`/`shortDescription`/`description` + AI Assistant panel present; provider dropdown locked to the org choice.
5. Set `AI_API_KEY` in `.env` → Generate `shortDescription` → returns text. Customer `/api/ai/assistant` also works with same model.
6. Blank `AI_API_KEY` → super admin sees "not configured" notice; generation endpoints return clean 503 (discoverable, not a crash).

### Phase 5 — Integration test (optional)
- Extend `test:int` (vitest) to mock the central provider and assert `/api/ai-generate-field` + `/api/ai/assistant` return 200 with generated text when central key present. Minimal, only if a harness exists.

## Files touched
- `src/globals/SiteSettings.ts` — new AI tab (provider dropdown + key + model).
- `src/lib/aiSettings.ts` — central config reader (new).
- `src/payload.config.ts` — remove per-user key injection; add `providers` array; remove trailing lock plugin.
- `.env.example` / `.env` — `AI_PROVIDER`/`AI_API_KEY`/`AI_MODEL`; drop `ALLOW_USER_AI_KEYS`.
- `src/app/(frontend)/api/ai/assistant/route.ts` — use central provider/key/model.
- `src/components/admin/AINotConfiguredNotice.tsx` — retarget to central key (rename/rewrite copy).
- `src/collections/Users.ts` — NO change (per-user AI fields removed by plugin config, not this file).
- `src/collections/Properties.ts` — NO change (plugin injects Generate + AIInput).

## Out of scope
- Per-user/per-agent API keys (explicitly rejected — portal model).
- Live DB-driven provider switching without redeploy (Option B; only if requested).
- Encryption-at-rest for the central key (stored in env/secret store; Settings field masked in UI).

## Risks / notes
- **Access on the AI tab:** today `site-settings.update` allows `admin` too. If you want *only* super_admin to change the AI provider, tighten the global's `update` access for this tab (Payload doesn't do per-tab role gating natively; either restrict the whole global to `super_admin` or use a `condition`/`admin.hidden` based on `user.role` via a custom component). Confirm desired scope.
- **Env is the live binding:** changing the provider in the Settings global under Option A requires the deploy env to also change (restart). This matches how `maps.googleMapsApiKey` works today. If truly live switching is required, we must go Option B.
- **Provider SDKs:** only `@ai-sdk/google` is installed. If super admin selects OpenAI/Anthropic/Mistral/OpenRouter, that `@ai-sdk/*` package must be added to deps or the lazy import throws. Plan Phase 3 to lazy-import and document that selecting a non-Google provider requires installing its SDK.
- **Token guard** (`maxTokenUsage`) still caps usage per user — retained.
