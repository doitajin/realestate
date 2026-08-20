# Central AI Configuration — Implementation Plan

> **Authoritative spec:** `docs/Central-AI-Configuration-Plan.md` (sections 1–27). This file is the *operational* plan: concrete repo edits, the adapter seam that resolves the plugin's build-time constraint, and real verification gates. Follow the doc's 15 non-negotiable rules.
>
> **Supersedes** `.hermes/plans/2026-08-20-superadmin-central-ai-config.md` (that earlier draft assumed an env-primary model the doc rejects).

## The one hard constraint + how the adapter solves it
`@mvriu5/payload-ai@1.6.4` resolves its key **per-request** from `managedProvider.apiKey || process.env.<PROVIDER>_API_KEY` (`features/providers/runtime.js:12`). Its `providers` array is **build-time only** (`index.js` reads it once at `buildConfig`). Therefore:
- We MUST pass a `providers` array (forces `allowUserApiKeys=false` → **no per-user key fields injected**, satisfying "no per-user keys").
- The array enumerates *capability* (which providers the org may use), with `apiKey` left `undefined` so resolution falls through to env.
- **Adapter = `syncAIEnv()`**: when the DB `site-settings.ai` is complete, copy its provider/key/model into `process.env.<PROVIDER>_API_KEY` / `<PROVIDER>_MODEL` (and normalized `AI_PROVIDER`/`AI_API_KEY`/`AI_MODEL`). When DB is absent, leave env untouched (the `.env` fallback). Called in `payload.config.ts` `onInit` **and** in a `site-settings` `afterChange` hook → DB becomes live primary with **zero redeploy** (rule #12). No plugin internals touched.
- For our *own* code (customer route, status, test-connection) we use an in-memory cached `getAISettings()` (DB → env fallback, never merge partials) + `getAIModel()` factory.

Caveat: runtime `process.env` mutation is valid on the long-running Node server (`next start`/`next dev`, `runtime:'nodejs'`). Document that serverless deploys would instead need the env set at build — out of scope.

## Files to create
- `src/lib/ai/config.ts` — `getAISettings()`, `isAIConfigured()`, `getAIStatus()`, `syncAIEnv()`, short-TTL cache invalidated on settings change. DB-primary / env-fallback, never merge partials (rule #4). Never returns the key to client.
- `src/lib/ai/provider.ts` — `getAIModel()` factory; lazy `import('@ai-sdk/<provider>')` (google/openai/anthropic/mistral/openrouter); returns `AI_PROVIDER_SDK_MISSING` if SDK absent (no crash).
- `src/lib/ai/models.ts` — default model per provider (reuse plugin's `defaultAIModels` values: google `gemini-2.5-flash`, openai `gpt-4.1-mini`, etc.).
- `src/lib/ai/errors.ts` — central error codes from doc §22 (`AI_NOT_CONFIGURED`, `AI_CONFIGURATION_INCOMPLETE`, `AI_PROVIDER_UNSUPPORTED`, `AI_PROVIDER_SDK_MISSING`, `AI_AUTHENTICATION_FAILED`, `AI_MODEL_UNAVAILABLE`, `AI_REQUEST_FAILED`, `AI_DISABLED`). No key/stack/env leakage.
- `src/lib/ai/index.ts` — barrel.
- `src/components/admin/AISecretField.tsx` — masked API key field: shows `••••••`, modes **Keep existing / Replace / Clear**; writes plaintext on save, `beforeChange` encrypts.
- `src/components/admin/AIStatusPanel.tsx` — status indicator (Connected / Not Configured / Incomplete / SDK Missing / Connection Failed) + **Test Connection** button (server action / endpoint).
- `src/app/(frontend)/api/ai/test-connection/route.ts` — super-admin-only; minimal model call; safe diagnostics only.

## Files to modify
- `src/globals/SiteSettings.ts` — add **AI** tab: `ai.enabled` (checkbox, default true), `ai.provider` (select: google/openai/anthropic/mistral/openrouter, default google), `ai.apiKey` (text via `AISecretField`, conditional on provider, required when enabled), `ai.model` (optional text). Tighten global `update` access so only `super_admin` can change `ai.*` (rule #11). Add `beforeChange` to (a) validate provider ∈ allowed, (b) require key when enabled, (c) encrypt key; `afterChange` calls `syncAIEnv()`.
- `src/payload.config.ts` — **remove** the trailing super-admin-lock plugin that touched `users.aiProvider`/`aiApiKey` (no longer exist). Set `allowUserApiKeys:false` implicitly by passing `providers:[...]` (all 5, `apiKey:undefined`, `models`, `defaultModel` from env). Keep `generateFields/aiInput/translate/maxTokenUsage`. Add `onInit` that runs `syncAIEnv()`.
- `src/app/(frontend)/api/ai/assistant/route.ts` — remove hardcoded `google()` + `GOOGLE_GENERATIVE_AI_API_KEY`; use `getAISettings()` + `getAIModel()` (doc §13). Returns `AI_NOT_CONFIGURED`/`AI_CONFIGURATION_INCOMPLETE` as 503/400 with safe messages.
- `src/components/admin/AINotConfiguredNotice.tsx` — rewrite to central resolver: super_admin → "No central AI configuration. Configure under Site Settings → AI."; others → "AI features are currently unavailable." (doc §23).
- `src/collections/Users.ts` — verify no `aiProvider`/`aiApiKey` references remain (they won't; plugin no longer injects them).
- `.env.example` / `.env` — add `AI_PROVIDER=google`, `AI_API_KEY=`, `AI_MODEL=gemini-2.5-flash` (fallback/bootstrap). Keep `GOOGLE_GENERATIVE_AI_API_KEY` optional. Remove `ALLOW_USER_AI_KEYS` (dead).
- `package.json` — add `@ai-sdk/openai`, `@ai-sdk/anthropic`, `@ai-sdk/mistral`, `@openrouter/ai-sdk-provider` (lazy-imported; install so all providers work). `@ai-sdk/google` already present.
- `admin/importMap.js` — regenerate to register new client components (`AISecretField`, `AIStatusPanel`).

## Encryption at rest (rule #7)
- `beforeChange` encrypts `ai.apiKey` with AES-256-GCM using a key derived from `PAYLOAD_SECRET` (available at runtime). Store ciphertext + iv in the field. `syncAIEnv()` decrypts to populate env. The masked client component never receives plaintext on read (Payload returns ciphertext; component shows `••••••` and only sends a new value when user chooses Replace). Clear → empty field.

## Phased execution (maps to doc §25)
1. **P1 — Audit** (done in planning): current paths = plugin per-user mode + `users.aiProvider/aiApiKey` + hardcoded Google in customer route + dead `ALLOW_USER_AI_KEYS`. ✅ documented.
2. **P2 — Remove per-user keys**: edit `payload.config.ts` (drop trailing lock plugin, add `providers:[...]`), confirm `Users.ts` clean. Verify no refs.
3. **P3 — Build `src/lib/ai/*`**: config/resolver/provider/models/errors.
4. **P4 — Site Settings AI tab** + masked field + encryption + access + `syncAIEnv` in `afterChange`.
5. **P5 — DB→ENV resolution** in `config.ts` + `onInit`.
6. **P6 — Provider SDK deps** install + lazy factory.
7. **P7 — Payload AI centralized** (covered in P2/P5).
8. **P8 — Property AI verify**: Generate buttons on `title`/`shortDescription`/`description` + Assistant panel use central config (plugin reads env we maintain).
9. **P9 — Translation** uses central (plugin-managed; confirm no hardcoded provider).
10. **P10 — Customer assistant** rewrite to `getAISettings()`/`getAIModel()`.
11. **P11 — Test Connection** endpoint + status panel.
12. **P12 — Verify** (below).

## Verification (real gates — doc §26/§12)
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → 0 errors.
- `npm run build` → success (proves no dangling `users.aiProvider/aiApiKey` refs, import map clean).
- `npm run generate:importmap` → registers new client components.
- **Behavioral (doc §26 tests 1–10):**
  1. DB Google → active Google. 2. DB OpenAI → OpenAI. 3. DB empty + ENV Google → Google. 4. DB incomplete (provider, no key) → "Configuration incomplete", no silent fallback. 5. DB+ENV empty → "AI not configured". 6. Change provider in Settings → next request uses new provider (no redeploy). 7. Agent opens Users → no API-key fields. 8. Agent uses property AI → works via central config. 9. Customer `/api/ai/assistant` → same central provider/model. 10. Browser network → API key never exposed.
- `npm run test:int` (vitest) green if a harness exists; add a unit test for `getAISettings()` priority + partial-merge rejection.

## Risks
- Runtime `process.env` mutation: fine on Node server; note serverless limitation.
- Selecting provider in the property editor: with `managedProviders` present, the client dropdown offers all 5 org providers (users pick from org-allowed list, same central key). Acceptable per role model (admin/agent use AI, can't change key). If you want the dropdown hidden for non-super-admins, that needs a custom AIInput wrapper — flag if required.
- Encryption key = `PAYLOAD_SECRET` derived; rotating `PAYLOAD_SECRET` would invalidate stored keys (re-enter required). Document.
