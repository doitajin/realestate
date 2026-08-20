# Payload-AI: In-Admin "Add API Key" — SUPER_ADMIN ONLY — Plan

> **For Hermes:** Use subagent-driven-development skill to implement task-by-task (after user says "implement").

**Goal:** Expose the plugin's built-in **AI Provider + AI API Key** fields in the Admin user account, **visible/editable only to `super_admin`**, so only a super admin can add (and override) AI keys from the Payload CMS UI. All other roles keep using the central org key via the plugin's env fallback.

**Why:** User confirmed there is an easy, plugin-native "add API keys in Payload CMS" option and wants it restricted to super admins only.

---

## Grounded facts (verified in `node_modules/@mvriu5/payload-ai/dist`)

1. `addAccountFields({ allowUserApiKeys, config })` (`plugin/admin.js`) injects two fields onto the **admin user collection** (`config.admin.user` slug = `users`):
   - `aiProvider` — `select`, options = `aiProviders` (`openai`|`google`|`mistral`|`claude`|`openrouter`), `defaultValue:'openai'`, condition `hasAuthenticatedUser`.
   - `aiApiKey` — `text`, rendered via client component `@mvriu5/payload-ai/client#AIApiKeyField` (masked).
   - These are added **ONLY when** `providers` array is **absent** AND `allowUserApiKeys !== false`. (Managed mode with a `providers` array suppresses both fields.)
2. **Key resolution** (`features/providers/requestContext.js:44`): `apiKey = allowUserApiKeys===false ? null : user.aiApiKey`, then `getProviderConfig` (`runtime.js`) does `userKey || process.env.<PROVIDER>_API_KEY`.
   - ⇒ **If a user's `aiApiKey` is blank, it falls back to the provider env var.** So a central `GOOGLE_GENERATIVE_AI_API_KEY` still powers AI for everyone; only super admins may override per-account.
3. `src/access/index.ts` already exports `isSuperAdmin: Access` = `({ req: { user } }) => user?.role === 'super_admin'`. Reuse it.

---

## Design

- Run the plugin with `allowUserApiKeys: true` and **no `providers` array** → fields `aiProvider`/`aiApiKey` are injected onto `users`.
- Immediately after the plugin runs, **post-process** the `users` collection to set on those two fields:
  - `access: { read: isSuperAdmin, update: isSuperAdmin }`
  - This hides/edits them for admin/agent/customer, but they remain usable by super_admin.
- Non-super-admins: AI works via the central env key (fallback). They never see the key UI.
- super_admin: sees AI Provider + AI API Key in their own account; can set a per-account key or leave blank (→ env fallback).

> Note: the plugin's own `condition: hasAuthenticatedUser` stays; our `access` layer is what enforces super_admin-only. `access` wins for API/field visibility; the admin UI also respects field `access` for edit forms.

---

## Implementation tasks

### Task 1 — Switch payload.config.ts to user-key mode (no providers array)
File: `src/payload.config.ts`, payload-ai plugin block (~line 138).
- Remove the `providers: [...]` array.
- Set `allowUserApiKeys: true`.
- Keep: `generateFields: true`, `aiInput: true`, `translate: true`, `maxOutputTokens: 1200`, `maxTokenUsage: { type:'user', perDay:50000, perWeek:250000 }`.
- (Optional) add `models` to pin provider defaults — skip unless user wants specific models.

### Task 2 — Post-process `users` to restrict the AI key fields to super_admin
In `payload.config.ts`, after the plugin array is applied (the plugin mutates `config.collections` in place during `buildConfig`'s plugin execution), add a guard that runs on the resolved config. Cleanest approach: wrap with a final step.

Implementation: after `export default buildConfig({...})` is constructed, the plugins have already mutated collections. We can instead apply the restriction by **iterating `config.collections` inside the `onInit` or by post-editing before return**. Simplest reliable method:

```ts
// After payloadAiPlugin is in the plugins array, the injected fields exist on
// the users collection at build time. Lock them to super_admin:
const adminUserSlug = 'users' // config.admin.user
const userCol = config.collections?.find((c) => c.slug === adminUserSlug)
if (userCol) {
  for (const f of userCol.fields) {
    if (f.name === 'aiProvider' || f.name === 'aiApiKey') {
      f.access = { read: isSuperAdmin, update: isSuperAdmin }
    }
  }
}
```
Place this **after** the `plugins` array is defined but the fields are injected by the plugin during `buildConfig`. Since plugin functions run inside `buildConfig` after the config object is fully built, the above top-level scan must run **inside a wrapping function**. Use a tiny local plugin or run it in `onInit`:
- Preferred: a no-op plugin pushed last: `plugins.push((c) => { /* set access on users.aiProvider/aiApiKey */ return c })`.
- This guarantees it runs after `payloadAiPlugin` injected the fields.

### Task 3 — Provide org fallback keys in `.env`
File: `.env.example` + `.env`.
- Keep `GOOGLE_GENERATIVE_AI_API_KEY` (already present) — org default.
- Add `OPENAI_API_KEY=*** (and optionally `ANTHROPIC_API_KEY`, `MISTRAL_API_KEY`, `OPENROUTER_API_KEY`) so whichever provider a super admin selects has a working fallback when their per-account key is blank.
- Document: "If AI API Key is left blank, the matching `PROVIDER_API_KEY` env var is used (org default)."

### Task 4 — Regenerate import map
- `npm run generate:importmap` (registers `@mvriu5/payload-ai/client#AIApiKeyField` masked-field component).

### Task 5 — Verify (real gates)
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → 0 errors.
- `npm run build` → success.

### Task 6 — Manual smoke test (dev)
- `npm run dev`.
- Log in as **super_admin** → edit own Users account → confirm **AI Provider** + **AI API Key** fields appear and are editable.
- Log in as **admin/agent** → edit own account → confirm the two AI fields are **NOT** visible.
- super_admin sets a key (or leaves blank) → AI Assistant / Generate works (blank → env fallback).
- Confirm non-super-admin AI still works via env key.

---

## Files touched
- `src/payload.config.ts` — remove `providers` array; `allowUserApiKeys: true`; add trailing no-op plugin that sets `access` on `users.aiProvider`/`users.aiApiKey` to `isSuperAdmin`.
- `src/collections/Users.ts` — **NO change** (plugin injects fields; we restrict via post-process).
- `.env.example` — add provider fallback key vars.
- `.env` — set values (user-supplied secrets).
- `npm run generate:importmap` — admin bundle update (no file edit).

## Risks / notes
- **Managed → user mode**: removing `providers` means the central Google key is fallback-only (not "managed"). Acceptable — fallback is supported (verified in `runtime.js`).
- **Key storage**: `aiApiKey` is stored **plaintext** in the `users` DB (masked in UI only). Mitigations: field `access` is super_admin-only (limits who can read it via API), and we will note in README that super-admin keys are stored unencrypted at rest. Optional hardening (out of scope unless requested): encrypt at rest / move to a secrets collection.
- **RBAC interaction**: the plugin injects fields with `condition: hasAuthenticatedUser`; our `access: isSuperAdmin` overrides for visibility/edit. The existing RBAC plugin governs collection-level access, not these injected fields — our `access` is the enforcement. Verify in Task 6 that an agent truly cannot see/edit them.
- **Token guard** still applies per-user (`maxTokenUsage`), so super-admin key usage is still capped.

## Out of scope
- Per-user keys for non-super-admins (explicitly excluded by this request).
- Encryption-at-rest for the key (documented risk only).
- Public/customer AI key entry (customers use the unauthenticated `/api/ai/assistant` with the central key).
