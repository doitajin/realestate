# PHASED PLAN — Phase 0: Register @zealamic/payload-plugin-rbac (live, non-breaking)

## Context
The plugin `@zealamic/payload-plugin-rbac@1.3.0` is installed but NOT registered in
`payload.config.ts`. Our RBAC is currently the hand-rolled `src/access/index.ts` role guards.
Per the requirement "Authentication → Users → Roles → Permissions → Scopes → Authorization
Service, before Super Admin", Phase 0 makes the plugin LIVE without breaking existing behavior:
register it, create its collections via migration, and bootstrap a super admin. The existing
`access/index.ts` guards stay in place this phase (dual-running) so nothing regresses.

Plugin facts (verified from package exports):
- Exports `payloadPluginRBAC`, `getPermissionAccess`, `getSuperAdminAccess`, `getAuthenticatedOrSuperAdminAccess`, `CONSTANTS`, etc.
- `autoModifyUsersCollection: true` auto-adds `isSuperAdmin` + role/permission fields to Users.
- Plugin collections (permission-features/-actions/permissions/roles/roles-permissions) are
  super-admin-only by default → a super admin MUST be bootstrapped or Admin is locked out.
- `targetCollections` auto-adds a `createdBy` ownership field + create hook. We START with an
  EMPTY `targetCollections` in Phase 0 to avoid an immediate extra schema migration we cannot
  easily verify on the slow/cold local Postgres. Scoped collections are wired in later phases.

## Phase 0 steps

### Step 1 — Register the plugin in payload.config.ts
- Import `payloadPluginRBAC` from `@zealamic/payload-plugin-rbac`.
- Add to the `plugins` array:
  ```ts
  payloadPluginRBAC({
    autoModifyUsersCollection: true,
    targetCollections: [],
  })
  ```
- Keep `seoPlugin` and all existing collections/globals untouched.
- This is the ONLY code change in Phase 0. Existing `Users.ts` `role`/`status` fields remain;
  the plugin adds `isSuperAdmin` alongside.

### Step 2 — Regenerate Payload types
- Run `npm run generate:types` so `payload-types.ts` includes the plugin's new collections
  (permission-features, etc.) and the Users `isSuperAdmin` field. Verify no type errors.

### Step 3 — Create + run migration
- `npx payload migrate:create` (creates migration for the 5 RBAC collections + Users augmentation).
- `npx payload migrate` (applies). NOTE: local Postgres is very latent when cold (1–4 min);
  allow generous timeout. If `migrate:create` needs the DB, run it; if it fails due to latency,
  fall back to `db:push`-style (Payload `push: true` already set for non-prod) — confirm the
  RBAC collections appear by checking `npx payload` / types.

### Step 4 — Bootstrap a super admin
- Create `scripts/bootstrap-superadmin.ts` that uses Payload Local API to set
  `isSuperAdmin: true` (+ ensure `role: 'super_admin'`) on the first existing user, OR creates
  one if none exists. Run with `tsx`. Idempotent (skip if already SA).
- This prevents the plugin's SA-only lockout of Admin.

### Step 5 — Verify (no regression)
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → 0 new errors.
- `npm run build` → compiles (proves plugin import + config valid under Turbopack/Next 16).
- Boot check (if DB allows): `npx payload` shows RBAC collections; a user with `isSuperAdmin`
  can open Admin → Roles/Permissions. If DB is too slow for a live boot, the build + types
  passing is the gate and we note the live boot as a follow-up.

## Notes / out of scope (explicit)
- We do NOT yet wire `getPermissionAccess` onto app collections (that's Phase 2).
- We do NOT yet define permission-features/actions/roles seed data (Phase 1).
- We do NOT yet enforce `Users.status` (suspended/disabled) — still a known gap, handled later.
- Existing `access/index.ts` guards remain active this phase (no behavior change to endpoints).
- Multi-role vs single-role decision deferred to Phase 1 (plugin supports multi-role; spec
  prefers single primary role — we will reconcile then).
