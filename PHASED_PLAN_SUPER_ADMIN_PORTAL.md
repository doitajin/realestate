# PHASED PLAN — Super Admin Portal (per docs/super-admin-modules-and-functionalities(1).md)

## Context
The spec describes a ~50-module Super Admin portal across 103 sections. After auditing it against
the work already done (RBAC Phases 0–5 + the plugin translation fix), the picture is:

**The RBAC security architecture the spec demands (§79–103) is ALREADY DELIVERED** by
`@zealamic/payload-plugin-rbac` + our wiring:
- Dynamic roles (create/edit/activate/deactivate/delete) — §79–81, §95–96 → plugin `roles` collection
- Permission matrix UI — §89, §154 → plugin `RolePermissionMatrixClient` (now labelled via translations)
- `dataScope` all/own/assigned — §82–83, §100 → plugin `DATA_SCOPE`
- Multiple roles + union — §84 → plugin supports `roles[]` on users
- Protected `super_admin` — §85 → plugin `isProtectedSuperAdminUserDoc`
- Server-side enforcement — §91, §101 → Phase 2 `getPermissionAccess` on 15 collections + Phase 4 route guards
- Permission registry from code — §90 → `scripts/seed-rbac.ts` + plugin catalog

Per the spec's own architectural principle (§77, §103): **Payload = CMS/data layer; Next.js =
operational dashboard; RBAC must be dynamic, not hard-coded `if role==='admin'`**. Our model matches
this. Re-building RBAC would duplicate the plugin.

**What is genuinely still missing** is the *custom Next.js operational portal* for business modules
and a few RBAC-adjacent safeguards the plugin does not provide.

## Gap analysis (spec module → status)

| Spec module | Status | Where it lives |
|---|---|---|
| Auth / Users status enforce | ✅ Done | Phase 3 `beforeLogin` |
| RBAC (roles/perms/matrix/scope) | ✅ Done | Plugin + Phases 0–5 |
| Role Management UI | ✅ Done (Payload) | `/admin/collections/roles` |
| Permission Matrix | ✅ Done (Payload) | plugin matrix (translated) |
| User Management (suspend/reactivate) | 🟡 Partial | `/dashboard/admin` has table + suspend toggle; full edit in `/admin/collections/users` |
| Agent / Customer / Property / Project / Location / Media / SEO / CMS | ✅ Done (Payload) | respective Payload collections |
| Property Approval workflow | 🟡 Partial | `properties/review` API + status flow exists; no dedicated UI |
| Lead & CRM Management | 🟡 Partial | `Enquiries` collection + `/api/enquiries` |
| Viewing Management | 🟡 Partial | `ViewingRequests` collection + `/api/viewings` |
| Super Admin Dashboard (KPIs) | ✅ Done (Payload native) | Payload Admin shows per-collection counts; the custom `/dashboard/admin` KPI cards duplicate this and are redundant for a Super Admin who already uses `/admin`. No separate custom KPI dashboard needed. |
| Admin-panel entry (Phase 6) | ✅ Done | `src/proxy.ts` gates `/admin` to `admin`/`super_admin`. It delegates session verification to `payload.auth()` (no hand-rolled JWT secret) and reads the authoritative `role`. Non-admins → `/dashboard/*`; unauth → `/login`. Verified live: super admin → 200; others blocked. Also added `saveToJWT: true` to `Users.role` so the role is available on the session. |
| Audit Logs (§39, §93, §101) | ❌ Missing | No audit collection/trail for role/permission/user changes |
| Effective Permissions Preview (§97) | ❌ Missing | Not shown when editing a user |
| Security Center / Sessions (§42–43) | ❌ Missing | No session revocation UI |
| Reports / Analytics (§36–38) | ❌ Missing | No custom reports page |
| System Settings / Platform Config (§45–59) | 🟡 Partial | `SiteSettings`/`SeoSettings` globals exist |
| MFA (§44, §68) | ❌ Missing | Not required for MVP |
| Background Jobs / Health / Backups (§51–57) | ❌ Missing | Infrastructure; out of MVP scope |
| Arabic/RTL admin (§49, §71) | 🟡 Partial | App is bilingual (en/ar); admin UI RTL not verified |

## Decision
Build the **genuine gaps only**, in the spec's own priority order (§74 MVP, §78 order, §76 DoD). Do
NOT re-implement what Payload/the plugin already provides. Keep each new surface server-rendered,
gated to `super_admin`/`admin`, daisyUI-styled, reusing existing `/api/*` routes.

## Proposed phases

### Phase A — Close RBAC-adjacent safeguards (highest spec priority, §101)
1. **Audit Log collection** (`audit-logs`): fields `actor, action, resource, resourceId, oldValue,
   newValue, reason, ip, userAgent, createdAt`. Append on: user role/status change, role
   create/update/delete, permission-matrix change (hook on `roles`/`roles-permissions`).
2. **Effective Permissions preview** on the user edit screen (§97): a read-only panel computing the
   union of the user's assigned roles' grants (read from `roles-permissions`). Add to
   `/dashboard/admin` user rows (expandable) or a user detail page.
3. **Role-change audit** (§93): call the audit logger from the user/role mutation paths.

### Phase B — Operational portal pages (spec §74 MVP, build only what's missing in custom Next)
4. **/dashboard/admin** already exists → extend with: Agent Management, Customer Management,
   Property Approval queue, Leads board, Viewings board (read + link to CMS edit; actions reuse
   existing `/api/*` routes). These are *list+action* pages over existing collections, not new data.
5. **/dashboard/admin/reports** — KPI aggregation page (property/lead/viewing metrics from counts).
6. **/dashboard/admin/audit-logs** — table over the new `audit-logs` collection.
7. **Session/Security** — lightweight: list active user sessions (read `users_sessions`) + a
   "revoke all sessions" action (clear `users_sessions` for a user) — optional, low priority.

### Out of scope (explicit, per §77 / MVP)
- Background jobs, system health, backups, MFA, storage monitoring, feature flags, data
  import/export, cache/reindex UIs — infrastructure-heavy; defer unless requested.
- Re-building Property/Project/Media/Location/SEO/CMS management in custom Next — Payload already
  owns these (spec §77).

## Verification per phase
- `npx tsc --noEmit` → 0 errors; `npm run lint` → 0 new errors; `npm run build` → compiles.
- Live: gate check (non-super-admin redirected/403), audit row created on a role change, KPI page
  renders counts.

## Recommended first step
Start with **Phase A (audit log + effective-permissions preview)** — it directly satisfies the
spec's RBAC security checklist (§101) and is small, high-value, and verifiable. Confirm before
building the broader portal pages.
