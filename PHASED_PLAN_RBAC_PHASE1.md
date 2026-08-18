# PHASED PLAN — Phase 1: Seed RBAC permission model + bootstrap super admin

## Context
Phase 0 registered `@zealamic/payload-plugin-rbac` and pushed its 5 collections
(`permission_features`, `permission_actions`, `permissions`, `roles`, `roles_permissions`)
+ `users.is_super_admin` to the DB. The collections are empty — no permission catalog, no roles,
and no super admin is bootstrapped (plugin locks RBAC collections to super admins by default).

Phase 1 makes the plugin *usable*: seed the permission catalog + the 4 roles from our spec
(`07-auth-rbac.md` §25 matrix), and bootstrap `is_super_admin` on the existing admin user so the
Admin RBAC UI is reachable. This is data seeding only — no code/guard changes, no behavior change
to running endpoints (those come in Phase 2 when we wire `getPermissionAccess`).

## Field shapes (verified from plugin dist .d.ts)
- permission_features: { code: string, sortOrder?, status: 'active'|'inactive' }
- permission_actions: { code: string, sortOrder?, type?: 'main'|'sub', status }
- permissions:       { permissionFeature: rel, permissionAction: rel, status }
- roles:             { code, name, description?, status, dataScope: 'all'|'own'|'hierarchy' }
- DATA_SCOPE = all | own | hierarchy
- users: is_super_admin (bool) — added by autoModifyUsersCollection

## Phase 1 steps

### Step 1 — Write seed script `scripts/seed-rbac.ts`
Idempotent (skip-if-exists by `code`). Using Payload Local API (`getPayload`):
1. **permission_features** (feature codes, matching spec resources):
   properties, projects, developers, locations, amenities, agents, media,
   users, customers, leads, viewings, enquiries, favorites, saved-searches,
   notifications, agent-applications, settings, roles, permissions
2. **permission_actions**: create, read, update, delete, publish, assign, export
3. **permissions**: create one ACTIVE row per (feature × action) pair
   (full cartesian — the matrix UI later toggles grants per role)
4. **roles** (code / name / dataScope / status):
   - super_admin  → "Super Admin"  → dataScope 'all'   → active
   - admin        → "Admin"        → dataScope 'all'   → active
   - agent        → "Agent"        → dataScope 'own'   → active
   - customer     → "Customer"     → dataScope 'own'   → active
   (dataScope 'own' = users see/edit only their own/created records; matches spec §15 scopes)

### Step 2 — Run `scripts/bootstrap-superadmin.ts`
Sets `is_super_admin: true` (+ role 'super_admin', status 'active') on admin@realestate.om
(existing user from seed.ts) or creates it if missing. Idempotent.

### Step 3 — Run seed script
`npx tsx scripts/seed-rbac.ts` — cold DB, generous timeout. Verify rows created.

### Step 4 — Verify (ground truth via DB, not just API 200)
- Query row counts: permission_features, permission_actions, permissions, roles.
- Confirm admin user has is_super_admin = true.
- `npx tsc --noEmit` → 0 errors; `npm run lint` → 0 new errors.

## Out of scope (explicit)
- Wiring `getPermissionAccess` onto app collections = Phase 2.
- Per-role granular permission assignment via the matrix UI = later (admin task); Phase 1
  creates the catalog + roles so the matrix is editable.
- Enforcing Users.status (suspended/disabled) = separate fix, still open.
- targetCollections scoping (agent "assigned" scope) = Phase 2/3.
