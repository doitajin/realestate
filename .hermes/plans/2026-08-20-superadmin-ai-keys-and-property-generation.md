# Super-Admin AI Keys + Native Property Field Generation — Phased Plan

> **For Hermes:** Plan-first. Do NOT implement until the user says "implement". Then implement phase-by-phase using real verification (tsc/lint/int-build/test green) and a dev smoke test.

## Goal (restated from user)
1. **Super-admin sets AI provider API keys** in the Payload admin (Settings → Users → own account), `super_admin` only. Other roles never see the key UI.
2. **AI agents work when adding a property**: the property create/edit form supports AI-assisted creation of fields — `title`, `shortDescription`, `description` — via the **plugin-native** Generate buttons + embedded AI Assistant panel. No custom draft agent.

## Grounded facts (verified in `node_modules/@mvriu5/payload-ai@1.6.4` + repo)
- Plugin is configured in `src/payload.config.ts:205` with `allowUserApiKeys: true`, `generateFields: true`, `aiInput: true`, `translate: true`, `collections.properties = { read, create, update }`.
- `addTextGenerationFields` (`features/content/fieldGeneration.js`) recurses into `tabs`/`blocks`/`collapsible`/`row`, so `Properties` (all fields wrapped in `tabs`) gets Generate controls on `title`, `shortDescription`, `description` automatically.
- Key resolution (`features/providers/runtime.js:12`): user `aiApiKey` → falls back to `process.env.GOOGLE_GENERATIVE_AI_API_KEY`. `@ai-sdk/google` is already a dependency. So the **central env key powers every authenticated editor** (agents/admins); a super-admin's per-account key only overrides for that super-admin.
- Trailing plugin (`payload.config.ts:252`) already injects `access: { read, update: isSuperAdmin }` on `aiProvider`/`aiApiKey`, and (when no central key) pushes `AINotConfiguredNotice`. Both are in the import map (`admin/importMap.js`).
- **Inconsistency to fix:** `payload.config.ts` hardcodes `allowUserApiKeys: true`, but `.env.example` has a dead `ALLOW_USER_AI_KEYS=false` that is never read. This misleads operators.
- Provider SDKs installed: only `@ai-sdk/google`. Other providers (openai/anthropic/mistral/openrouter) resolve lazily and throw if selected without the SDK. Since org default is Google, no extra SDK needed for the core flow.

## Design
- **Key setting** = super_admin-only, already implemented. We finalize it and make the env contract honest.
- **Usage** = any authenticated user who can edit a property (agent/admin/super_admin) sees Generate + AI Assistant. Gated only by `hasAuthenticatedUser`. This is correct: keys are centralized (env) or set by super_admin; *any* editor may use generation.
- **Making it work** = ensure a provider key exists (central `GOOGLE_GENERATIVE_AI_API_KEY` for org-wide use) and verify the `/api/ai-generate-field` + `/api/ai-chat` endpoints fire.

---

## Phase 1 — Finalize super-admin key settings
**Files:** `src/payload.config.ts`, `.env.example`, `.env`.

**Tasks:**
1. Wire `allowUserApiKeys` from env authoritatively and remove the dead var confusion:
   - In `payload.config.ts`, replace the hardcoded `allowUserApiKeys: true` with `allowUserApiKeys: process.env.ALLOW_USER_AI_KEYS !== 'false'` (default true; set `false` only to globally disable per-account keys and go managed-only). Keep `anyProviderKey` fallback logic.
   - In `.env.example`: keep `ALLOW_USER_AI_KEYS=true` (documented) and keep `GOOGLE_GENERATIVE_AI_API_KEY=` + `GOOGLE_GENERATIVE_AI_MODEL=gemini-2.5-flash`. Add a comment block: "Set the central key for org-wide AI. Super-admin may also set a per-account key in Users; per-account key overrides for that super-admin only."
2. Confirm the trailing super-admin-lock plugin stays (it already runs last and sets `access` on `aiProvider`/`aiApiKey`). No change unless line moved.
3. `npm run generate:importmap` to ensure `AIApiKeyField`, `AIInput`, `GenerateField`, `TranslateDocumentButton`, `Dashboard`, `AINotConfiguredNotice` are all registered (already present — re-run to be safe).

**Verify:** `npx tsc --noEmit` clean; `npm run lint` clean.

## Phase 2 — Make native generation actually work on property editor
**Files:** `.env` (user-supplied secret), optionally `src/components/admin/AINotConfiguredNotice.tsx` (clarity tweak).

**Tasks:**
1. Ensure `GOOGLE_GENERATIVE_AI_API_KEY` is populated in `.env` (user-supplied). This is what makes Generate/AI-Assistant work for agents/admins (central fallback).
2. Tweak `AINotConfiguredNotice` copy so super_admin understands: "No central AI key set. AI generation uses the central `GOOGLE_GENERATIVE_AI_API_KEY`. You may also add your own provider key below; it overrides only your account." Keep it discoverable, not a dead-end.
3. (No code change to Properties collection — plugin injection handles it.)

**Verify:** `npm run build` succeeds; dev smoke test below.

## Phase 3 — Dev smoke test (manual, the real gate)
1. `npm run dev`, open `/admin`.
2. **super_admin** → edit own Users account → confirm **AI Provider** + **AI API Key** fields visible & editable; non-super roles confirm they are hidden.
3. Open a **property** create/edit form → confirm Generate button on `title`, `shortDescription`, `description` and the AI Assistant panel at top.
4. Click Generate on `shortDescription` (with seed fields like location/price filled) → returns text (uses central key). Confirm token guard (`maxTokenUsage`) active.
5. **agent** account (no per-account key) → same Generate works via central env key.
6. If `GOOGLE_GENERATIVE_AI_API_KEY` blank → super_admin sees the "not configured" notice; generation endpoints return 503/clean error (acceptable — discoverable).

## Phase 4 — Integration test (optional, int suite)
- Add a vitest `test:int` case (or extend existing) that mocks `@ai-sdk/google` and asserts the plugin's `/api/ai-generate-field` endpoint returns 200 with generated text when `req.user` is an editor and a key/fallback is present. Keep minimal; only if a suitable harness exists.

---

## Files touched
- `src/payload.config.ts` — wire `allowUserApiKeys` from env.
- `.env.example` — honest AI key comments; `ALLOW_USER_AI_KEYS=true`.
- `.env` — user supplies `GOOGLE_GENERATIVE_AI_API_KEY` (secret).
- `src/components/admin/AINotConfiguredNotice.tsx` — clarity copy (optional).
- `admin/importMap.js` — regenerated (no manual edit).
- `Properties.ts` — NO change (plugin injects Generate + AIInput).
- `src/app/(frontend)/api/ai/assistant/route.ts` — NO change (separate customer assistant; already central-key gated).

## Out of scope
- Custom "auto-draft from facts" agent (user chose plugin-native only).
- Per-account keys for non-super-admins.
- Encryption-at-rest for `aiApiKey` (stored plaintext, masked in UI; documented risk).
- Extra provider SDKs beyond Google.

## Risks
- `aiApiKey` stored plaintext in `users` DB (plugin default). Mitigated by `access: isSuperAdmin`.
- If central key blank AND no super-admin key, generation is disabled but discoverable (notice + 503). Not a crash.
- Lazy provider imports: selecting a non-Google provider without its SDK throws. Org default stays Google → safe.
