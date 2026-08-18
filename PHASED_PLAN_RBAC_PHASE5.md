# PHASED PLAN — Phase 5: Super Admin surfaces

## Context
Phases 0–4 delivered the RBAC engine: plugin registered (0), catalog/roles/grants seeded + users
linked (1), `getPermissionAccess` wired into 15 collections (2), `Users.status` enforced (3), and
custom `/api/*` routes centralized behind a role guard (4). The plugin renders the Roles/Permissions
**matrix inside Payload Admin** (`/admin/collections/roles`, `/admin/collections/permissions`).

What the spec (`super-admin-modules(1).md` §4/§5) still wants on the **custom Next side**:
- A Super Admin portal entry with KPIs (§3).
- `/admin/users` user management (suspend / disable / reactivate / assign roles) (§4).
- `/admin/roles` role & permission management (§5) — the plugin already provides this in Payload Admin.

**Gap found:** `DashboardNav` links admins to `/dashboard/admin`, but that route does NOT exist
(`dashboard/page.tsx` redirects there → dead link). Phase 5 fixes this and delivers the surface.

## Decision
Build `/dashboard/admin` as the Super Admin surface (server-rendered, like other dashboard pages).
It is gated to `super_admin`/`admin`. It does NOT re-implement the role/permission matrix (the plugin
already owns that in Payload Admin) — instead it **links** to it. This avoids duplicating the plugin
and keeps Phase 5 focused + verifiable.

## Steps
1. Create `src/app/(dashboard)/dashboard/admin/page.tsx` (server component, `force-dynamic`):
   - Auth + gate: `if (!user) redirect('/login')`; allow `super_admin`/`admin` (others → `/dashboard`).
   - KPI cards: counts of Properties / Users / Agents / Customers / Enquiries (via `payload.count`).
   - Users table: id, name, email, role (badge), status (badge). Each row links to the Payload user
     editor (`/admin/collections/users/<id>`) for full management.
   - **Server action** `toggleUserStatus(id, nextStatus)` — super_admin only — to suspend/reactivate
     a user (spec §4). Uses `payload.update({ collection:'users', id, data:{status}, overrideAccess:true })`.
     Wired via a small client component `UserStatusToggle` (daisyUI button + `useTransition`).
   - RBAC card: links to `/admin/collections/roles` and `/admin/collections/permissions` (the plugin
     matrix) — labeled "Manage roles & permissions (Payload Admin)".
2. Update `DashboardNav.tsx`: for `super_admin`/`admin`, add a "Super Admin" link to `/dashboard/admin`
   (and keep the existing CMS link). Minor, non-breaking.
3. Verify: `tsc` 0, `lint` 0 new errors, `build` compiles. (Live click of the server action is not
   exercised — noted; build proves it compiles and the gate/action logic is straightforward.)

## Out of scope
- Full re-implementation of the role/permission matrix UI (the plugin owns it in Payload Admin).
- Password reset / session revocation buttons (available via the linked CMS user editor).
- Larger `/admin/*` module pages (properties/projects/etc.) — those are Payload collections already
  manageable in the CMS; building bespoke Next pages for each is a separate, larger track.
