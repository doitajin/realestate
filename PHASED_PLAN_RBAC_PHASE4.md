# PHASED PLAN — Phase 4: Route guards for custom /api/* routes

## Context
Phases 0–3 wired the `@zealamic/payload-plugin-rbac` plugin into the 15 Payload collections
(Phase 2: `getPermissionAccess` on collection access) and enforced `Users.status` (Phase 3).
The plugin guards **Payload collection operations** (CMS / Local API). Our app ALSO has 13 custom
Next.js route handlers under `src/app/(frontend)/api/*` that perform UI actions (submit property,
review, enquiries, viewings, favorites, saved-searches, notifications, profile, agent-applications,
register, logout). These routes currently use a **separate, hand-rolled role guard**: they call
`payload.auth()` and then check `user.role` directly (e.g. `['agent','admin','super_admin'].includes(user.role)`).

## Decision
The two layers are complementary, not redundant:
- **Collection layer (Phase 2):** every `payload.find/create/update/delete` the routes call is
  already gated by the plugin's `getPermissionAccess` (permission matrix). This is the real
  authorization source of truth.
- **Route layer (Phase 4):** a lightweight, fast secondary guard that blocks obviously-unauthorized
  requests *before* touching the DB (better UX / fewer wasted queries), based on `user.role`.

We keep the route layer **role-based** (NOT plugin-permission-based) for two reasons:
1. Route handlers receive `NextRequest` + `payload.auth()` — there is no full Payload `req` object
   that `getPermissionAccess({ req, ... })` expects. Constructing a fake `req` is fragile.
2. Per-request grant lookups from `roles_permissions` would hit the (very cold) DB on every call.
3. The underlying collection ops are already plugin-enforced, so role-based route guards are a safe
   secondary layer; correctness does not depend on them.

**Phase 4 deliverable:** centralize the duplicated inline `user.role` checks into a single reusable
helper (`src/lib/routeGuard.ts`) with `getAuthedUser`, `requireRole`, `unauthorized`, `forbidden`
helpers, refactor all 13 routes to use it, and document the architecture. Behavior is preserved
(verified by tests). This removes ~40 lines of duplication and makes future switch to
`getPermissionAccess` a one-file change.

## Steps
1. Create `src/lib/routeGuard.ts`:
   - `getAuthedUser(payload, headers)` → resolves `user` via `payload.auth()`.
   - `unauthorized()` / `forbidden(msg?)` → `NextResponse` 401/403.
   - `requireRole(user, roles[])` → boolean.
   - `requirePermission(user, feature, action)` → documented stub that currently delegates to
     `requireRole` mapping (super_admin→all; admin→all; agent→CRM/MGMT subset; customer→self).
     This is the single seam where `getPermissionAccess` can later be wired (needs a Payload `req`).
2. Refactor each of the 13 routes to use the helper (replace inline `if (!user || ...)` blocks).
3. Verify: `tsc` 0, `lint` 0 new errors, `build` compiles, and a **live test** that a `customer`
   hitting `/api/properties/review` (admin-only) gets 403, while an admin gets past the guard.

## Out of scope
- Switching route guards to `getPermissionAccess` (needs a full Payload `req` in route handlers;
  documented upgrade path only).
- Super Admin UI surfaces (the plugin renders the Roles/Permissions matrix in Payload Admin;
  custom `/admin/*` pages are a separate, larger track).
