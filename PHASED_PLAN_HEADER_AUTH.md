# PHASED PLAN — Frontend Header reflects auth session

## Context
`Header.tsx` is a static Server Component rendering hardcoded `Login` / `Sign up`
links on every frontend page, regardless of auth state. Nothing reads the session
cookie into the UI, so a logged-in user still sees "Login / Sign up". Payload already
stores the session in an httpOnly cookie; the frontend just never surfaces it.

## Goal
On every `(frontend)` page, the header shows:
- **Logged out:** `Login` + `Sign up` (unchanged).
- **Logged in:** user's name + a dropdown with a role-aware `Dashboard` link and `Logout`.

Approach: read the session once in the `(frontend)` root layout (server-side, via
`payload.auth`) and pass `user` to `Header`. No client JS required for the swap;
Logout uses a tiny client component hitting Payload's `/api/users/logout`.

## Phase 1 — Layout reads session + passes to Header
- In `src/app/(frontend)/layout.tsx`:
  - `getPayload({ config })`, then `const { user } = await payload.auth({ headers: await headers() })`.
  - Pass `user={user ?? null}` to `<Header />`.
  - Mark layout `export const dynamic = 'force-dynamic'` so it isn't statically cached
    without the session cookie.

## Phase 2 — Header becomes user-aware
- `src/components/Header.tsx`: accept `user: { id, name, role } | null`.
  - If `user`: render name button + dropdown:
    - `Dashboard` — role-aware: `super_admin`/`admin` → `/admin` (Payload CMS),
      `agent` → `/dashboard/agent`, `customer` → `/dashboard/customer`.
    - `Logout` — a `<LogoutButton />` client component.
  - Else: keep `Login` / `Sign up`.

## Phase 3 — Logout client component
- New `src/components/LogoutButton.tsx` (`'use client'`):
  - `fetch('/api/users/logout', { method: 'POST', credentials: 'include' })` then
    `router.push('/')` + `router.refresh()`.
  - Accessible `<button>`.

## Phase 4 — Verify
- `npx tsc --noEmit` → 0 errors in changed files.
- `npm run lint` → 0 new errors/warnings in touched files.
- Runtime (DB is slow here; optional): start dev, confirm header shows Login when no
  cookie, and name/Dashboard/Logout when logged in; Logout returns to Login state.

## Notes / out of scope
- No new collection, migration, or `generate:types` needed.
- Dropdown is CSS-driven (no JS state lib); kept simple and accessible.
- Does not change dashboard routing or RBAC — only the header's presentation.
