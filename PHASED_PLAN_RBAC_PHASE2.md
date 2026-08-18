# PHASED PLAN — Phase 2: Wire plugin enforcement (getPermissionAccess) + assign grants

## Context
Phase 0 registered `@zealamic/payload-plugin-rbac` and pushed its collections.
Phase 1 seeded the catalog (19 features × 7 actions = 133 permissions) + 4 roles + bootstrapped
a super admin. BUT: (1) users still only carry our legacy `role` enum — the plugin's `roles`
relationship is empty; (2) no role→permission grants are assigned; (3) every collection still uses
the hand-rolled `src/access/index.ts` role guards, so the plugin enforces **nothing yet**.

Phase 2 makes the plugin actually enforce authorization: link users to plugin roles, assign the
permission matrix to each role, and replace `access/index.ts` collection guards with
`getPermissionAccess({ featureCode, actionCode })`.

## Decisions (resolving earlier open questions)
- **Single primary role (per spec §13 MVP):** keep our `Users.role` enum as the source of truth.
  Phase 2 maps `role` → the matching plugin `roles` entry (super_admin/admin/agent/customer) so
  `getPermissionAccess` can resolve grants. Multi-role stays available but unused for now.
- **Permission-only enforcement in Phase 2 (no row-level data scope yet):** `getPermissionAccess`
  checks the feature+action permission + role grants. Row-level "own" scoping (`dataScope` via a
  `createdBy` field) is **Phase 3** — our collections use `customer_id`/`assigned_agent_id`
  relationship fields, not a `createdBy` text field, so scope mapping is non-trivial and scoped out.
- **Super-admin protections retained:** `deleteSuperAdminOnly` → `getSuperAdminAccess`;
  `canAssignRole` (only super_admin may assign super_admin) kept on the Users `role` field;
  `fieldAdminOnly` kept for privileged fields. These are not removed.

## Phase 2 steps

### Step 1 — Link users to plugin roles (`scripts/assign-rbac-roles.ts`)
For every user: set `roles` = [matching plugin role by `role` enum] and `is_super_admin` = true
iff `role === 'super_admin'`. Idempotent (skip if already linked). Uses Local API.

### Step 2 — Assign role→permission grants (`scripts/assign-role-grants.ts`)
For each plugin role, link the appropriate subset of the 133 `permissions` via the role's
`permissionMatrix` relationship (the join the plugin uses). Grant sets:
- **super_admin**: all 133 permissions.
- **admin**: all 133 (admin ≈ all; can manage roles/permissions/settings).
- **agent**: create/read/update/delete on properties, projects, developers, locations, amenities,
  agents, media, leads, viewings, enquiries, favorites, saved-searches, notifications,
  agent-applications; read on users, customers; **no** roles/permissions/settings management.
- **customer**: read on properties, projects, developers, locations, amenities, agents, media;
  create/read/update/delete on own favorites, saved-searches, notifications, enquiries, viewings;
  read/update own users (profile). **No** management collections.
Idempotent.

### Step 3 — Replace collection `access` with `getPermissionAccess`
In each of the 15 collections, swap `access/index.ts` helpers for `getPermission*`:
- `readOwnOrAdmin` → `getPermissionAccess({ featureCode: <res>, actionCode: 'read', options: {} })`
- `isAdmin`/`isAdminOrAgent`/`isSuperAdmin` create/update/delete → matching
  `getPermissionAccess({ featureCode: <res>, actionCode: 'create'|'update'|'delete' })`.
- Keep `Users`: `delete: getSuperAdminAccess`, `role` field `access: canAssignRole`,
  privileged fields `fieldAdminOnly` (unchanged).
Feature codes map 1:1 to our collection slugs (properties, projects, developers, locations,
amenities, agents, media, users, enquiries, viewings, favorites, saved-searches, notifications,
agent-applications, settings). `leads`/`customers` map to enquiries/users read.

### Step 4 — Verify
- `npx tsc --noEmit` → 0 errors; `npm run lint` → 0 new errors; `npm run build` → compiles.
- Run Step 1 + Step 2 scripts; DB-verify: each user has `roles` populated; each role has grants.
- Note: live click-through of /api routes is deferred (slow DB) — build + DB counts are the gate.

## Out of scope (explicit)
- Row-level `dataScope` ("own"/"assigned") → Phase 3 (needs `createdBy`/owner-field mapping).
- Enforcing `Users.status` (suspended/disabled) → still open, separate.
- Custom /api route guards still use `req.user.role` (untouched this phase).
