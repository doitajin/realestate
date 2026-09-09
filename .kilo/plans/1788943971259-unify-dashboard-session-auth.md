# Plan: Unify Dashboard Session Authentication

## Goal
Make every dashboard page enforce the full session check (session-row validity + MFA proof) by replacing weak `payload.auth()` calls with the project's `authenticate()` helper.

## Background (verified in code)
- `src/lib/auth.ts` defines two tiers:
  - `authenticateFirstFactor` — validates JWT **and** checks the `users_sessions` row exists / is not expired (`auth.ts:32-33`).
  - `authenticate` — first factor **plus** MFA proof cookie (`mfaSession.ts`).
- `(dashboard)/[locale]/layout.tsx:50` correctly uses `authenticate()`, but layouts alone do not reliably guard every page render path.
- **Inconsistency found:** several agent/customer pages use `payload.auth({ headers })` (Payload built-in JWT check only — no session-row expiry check, no MFA proof), e.g.:
  - `dashboard/agent/page.tsx:45`
  - other agent pages: `properties`, `leads`, `leads/[id]`, `follow-ups`, `calendar`, `availability`, `customers`, `notifications`, `performance`, `profile`
  - customer pages use `authenticate()` but some sub-pages may need a role re-check (verify during implementation).
- `admin/page.tsx:89` intentionally uses `authenticateFirstFactor` + explicit `isMfaVerified` redirect to `/dashboard/mfa` — keep that pattern (it needs the "not MFA-verified" distinction).
- Logout paths: `/api/users/logout` (Payload, used by `LogoutButton`) and `/api/logout` (custom, clears MFA cookies, used by customer dashboard form). Both are correct; no change.

## Tasks (ordered)

1. **Audit all `(dashboard)` pages** for auth call used:
   - `rg "payload.auth\(" "src/app/(dashboard)"` → list of pages using the weak check.
2. **Replace** `const { user } = await payload.auth({ headers: await headers() })` with:
   ```ts
   const { user } = await authenticate(payload, await headers())
   ```
   in every agent/customer dashboard page found in step 1. Ensure `getPayload` + `config` import exists (most pages already have it).
3. **Preserve existing role checks** (e.g. `if (!user || user.role !== 'customer') redirect(lpath('/login'))`) — only swap the auth source, do not alter redirect targets or role logic.
4. **Keep special cases as-is:**
   - `dashboard/mfa/page.tsx` — `authenticateFirstFactor` by design (MFA challenge page).
   - `dashboard/admin/page.tsx` and `dashboard/admin/reviews/page.tsx` — `authenticateFirstFactor` + explicit `isMfaVerified` redirect (needs unverified state).
5. **Type check + lint:** `tsc --noEmit` (or project's `tsgo`) and `npm run lint`.
6. **Tests:** run `npm run test:unit` (dashboard unit specs exist: `dashboard.test.ts`, `dashboard-pages.test.ts`, `dashboard-ui.test.ts`). Update any spec that mocked `payload.auth` for these pages.

## Risks / Notes
- `authenticate()` strips `mfaSecret` from the returned user; pages that read `user.mfaEnabled` still work (boolean is kept).
- `authenticate()` returns `null` user for MFA-enabled-but-unverified sessions → those users get redirected to `/login` instead of `/dashboard/mfa`. For plain agent/customer pages this is acceptable (MFA is currently admin-only per `Users.ts`); if MFA is later enabled for agents, revisit with the `admin/page.tsx` pattern.
- Do not modify `proxy.ts`, `lib/auth.ts`, or `lib/mfaSession.ts`.

## Validation
- `tsc --noEmit` clean.
- `npm run lint` clean.
- `npm run test:unit` passes.
- Manual smoke: login as agent → open each agent page directly (fresh navigation) → renders; logout → all dashboard URLs redirect to `/login`.

## Out of scope
- Consolidating `/api/logout` vs `/api/users/logout`.
- Changes to MFA enrollment/verification flows.
- Payload admin (`/admin`) panel gating (already handled in `proxy.ts`).
