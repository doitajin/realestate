# Super Admin Portal — Implementation Plan (mapped to spec)

**Spec:** `docs/super-admin-modules-and-functionalities.md` (103 sections)
**Stack:** Next.js 16 (App Router) + Payload CMS v3 + PostgreSQL + `@zealamic/payload-plugin-rbac`
**Status:** RBAC core + data collections + proxy gate are DONE. Operational management is
handled by Payload Admin. The custom Super Admin portal needs the *oversight* surfaces
(audit, effective perms, reports, security) that Payload does not provide.

---

## 0. Current State (verified)

| Area | Status | Evidence |
|---|---|---|
| RBAC plugin registered | ✅ Done | `payload.config.ts` `payloadPluginRBAC({...})` |
| Permission registry (133) + roles (4) + grants (355) | ✅ Done | Seeded; matrix renders in `/admin/collections/roles` |
| `saveToJWT` on `Users.role` | ✅ Done | `src/collections/Users.ts` |
| Admin-panel role gate (`/admin` → admin/super_admin only) | ✅ Done | `src/proxy.ts` (Node runtime, `payload.auth()`) |
| 16 collections RBAC-gated (read/create/update/delete) | ✅ Done | `src/access/index.ts` `permRead/Create/Update` + `ownOrAdmin` |
| Frontend API routes guarded | ✅ Done | `requireRole`/`requirePermission` in `@/lib/routeGuard` |
| Payload Admin management of all collections | ✅ Done | Native (properties, leads, customers via users, viewings, agents, projects, locations, media, CMS) |
| `/dashboard/admin` User Management (suspend/reactivate) | ✅ Done | `src/app/(dashboard)/dashboard/admin/page.tsx` |
| i18n (en/ar) for RBAC + friendly permission labels | ✅ Done | `src/i18n/payload/{en,ar}.ts` |

---

## 1. Gap Analysis — every spec module vs implementation

| Spec § | Module | Status | Notes |
|---|---|---|---|
| 1–3 | Dashboard / KPIs | ✅ Done (Payload native) | Per-collection counts shown in Payload Admin; custom KPI cards redundant |
| 4 | User Management | ✅ Partial | Suspend/reactivate + role assign in Payload; no password reset / login-activity / session revoke UI |
| 5, 79–89 | Role & Permission Management | ✅ Partial | Plugin provides Roles/Permissions collections + matrix in Payload Admin; no custom "Role Builder" dashboard UI; custom roles possible via Payload |
| 6, 7 | Agent Management / Assignment | ✅ Done (Payload) | `agents` collection + `assignedAgent` on properties/enquiries |
| 8 | Customer Management | ✅ Done (Payload) | Users collection (role=customer) |
| 9–12 | Property Management / Approval / Status / Price History | 🟡 Partial | Collections + statuses exist; **no price-history tracking**; approval flow = status field |
| 13 | Project Management | ✅ Done (Payload) | `projects` collection |
| 14, 15 | Location / Amenities | ✅ Done (Payload) | `locations`, `amenities`, `property-types` |
| 16–18 | Lead & CRM Management | ✅ Done (Payload) | `enquiries` collection + API routes |
| 19–21 | Viewing Management / Calendar / Conflicts | 🟡 Partial | `viewing-requests` + API; no calendar/conflict UI |
| 22–25 | CMS / Page Builder / Homepage / Nav | ✅ Done (Payload) | Payload CMS native |
| 26, 27 | Media Management / Security | ✅ Partial | `media` collection; no file-type/size config UI |
| 28, 29 | SEO Management / Controls | 🟡 Partial | Localization on; no dedicated SEO settings collection |
| 30, 31 | Notification Management / Templates | 🟡 Partial | `notifications` collection; no template editor |
| 32, 33 | Communication Integrations / Logs | ❌ Missing | No provider config / comms log (future) |
| 34, 35 | Search Management / Health | ❌ Missing | (future) |
| 36–38 | Analytics & Reports | ❌ Missing | **No reports page** (custom KPI cards removed as redundant) |
| 39–41 | **Audit Logs** | ❌ **Missing** | **No audit collection / trail** — critical MVP gap |
| 42, 43 | **Security Center / Sessions** | ❌ **Missing** | No session view/revoke UI (Payload stores `user.sessions`) |
| 44 | MFA Management | ❌ Missing | (future) |
| 45–48 | System Settings (company/viewing/lead/property) | ❌ Missing | No settings collection |
| 49 | Localization Settings | ✅ Done | Payload `localization: en, ar` |
| 50–54 | Integration / Jobs / Failed Jobs / Cache / Reindex | ❌ Missing | (future / infra) |
| 55, 56 | DB Maintenance / Backup | ❌ Missing | (infra; not web-UI) |
| 57, 58 | System Health / Storage | ❌ Missing | (infra monitoring) |
| 59–62 | Platform Config / Redirects / Flags / Maintenance | ❌ Missing | No feature-flags / maintenance-mode |
| 63, 64 | Admin Activity / Data Export | ❌ Missing | No export UI (permission `export` exists in registry) |
| 65 | Data Import | ❌ Missing | (future) |
| 66 | Bulk Operations | 🟡 Partial | Payload list bulk actions exist |
| 67, 68 | Super Admin Notifications / Security | ❌ Missing | (future) |
| 69–71 | Data Access / Safeguards / Admin vs Super Admin | ✅ Enforced | RBAC + proxy gate enforce this |
| 72–78 | API boundaries / relationships / MVP / order / principle | ✅ Aligned | Architecture matches §77 (Payload=CMS, Next=dashboard) |
| 79–89 | **Dynamic RBAC / Role Builder / Matrix** | ✅ Partial | Plugin matrix + roles; no custom dashboard Role Builder |
| 90, 91 | Permission Registry / Server-side authz | ✅ Done | Plugin `getPermissionAccess` + route guards |
| 92 | Authorization Service | 🟡 Partial | `perm*` helpers + `routeGuard`; no unified `authorization.can()` |
| 93, 94 | **Role/Permission Change Audit** | ❌ **Missing** | No audit trail (ties to §39) |
| 95, 96 | Role Deactivation / Deletion | 🟡 Partial | Plugin handles; super_admin role protected by `getSuperAdminAccess` |
| 97 | **Effective Permissions Preview** | ❌ **Missing** | Not shown on user edit |
| 98, 99 | Role Search / Usage | ✅ Partial | Payload list filters |
| 100–103 | DB Model / Security Rules / Order / Architecture | ✅ Aligned | Dynamic RBAC in place via plugin |

---

## 2. Recommended Implementation Phases

> Per the user's workflow: implement **one phase at a time**, with `tsc` + `lint` + `build`
> green before marking complete, and a live verification (real login cookie test) for gate changes.

### Phase A — Audit & Oversight (highest priority; spec MVP §74 + RBAC §102.14)
**Why first:** Audit logs are explicitly in the MVP list and the RBAC security checklist
(§101). Today there is zero trail of role/permission/user/property changes — a compliance gap.

- **A1 — Audit Log collection** (`src/collections/AuditLogs.ts`)
  - Fields: `actor` (user ref), `action` (enum: user_created, user_suspended, role_changed,
    property_published, property_archived, price_changed, lead_assigned, settings_changed, …),
    `resource` (collection slug), `resourceId`, `oldValue` (JSON, redacted), `newValue` (JSON),
    `ip`, `userAgent`, `createdAt`. `read` = super_admin only; `create` = system-only
    (`overrideAccess` from hooks). Immutable (no update/delete access).
- **A2 — Audit hooks** — `afterChange`/`afterDelete` on `users`, `roles`, `permissions`,
  `properties` writing to `audit-logs` (redact passwords/secrets).
- **A3 — Audit viewer** in `/dashboard/admin` (read-only table, super-admin gated) + link.
- **A4 — Effective Permissions Preview (§97)** — on the Users edit screen (Payload admin or
  dashboard), show the union of granted permissions for the user's roles. Compute from
  `roles_permissions` joins; display as a read-only list/matrix.
- **A5 — Security Center (§42–43)** — read `user.sessions` for the current super admin;
  show active sessions + a "revoke all my other sessions" action. (Full per-user revoke is a
  follow-up.)

**Verification:** seed a role change → confirm an `audit-logs` row is written; super-admin
sees it; customer/agent 403 on `/api/audit-logs`.

### Phase B — Reports & Analytics (spec §36–38)
- **B1 — Reports page** (`/dashboard/admin/reports`): property metrics (total/published/sold/
  rented/reserved/archived), lead metrics (new/contacted/qualified/converted/lost), viewing
  metrics (scheduled/completed/cancelled/no-show). Aggregate via Payload `count`/`groupBy`
  Local API (no new collection needed).
- Reuses the counts Payload already shows; presents them as a single dashboard view.

### Phase C — System Settings & Platform (spec §45–62, §66) — deferrable
- **C1 — `settings` singleton collection** (company info, currency, timezone, viewing
  defaults, lead settings). Super-admin managed.
- **C2 — Feature Flags collection** (§61) — lightweight key/value/enabled.
- **C3 — Maintenance mode** toggle (env or settings flag) + banner.

### Phase D — Role Scope (spec §82–84, §100) — architectural
- Extend RBAC with `scope` (all/own/assigned/team). Requires: scope field on
  `role_permissions` (or a scope collection), and updating `getPermissionAccess` usage in
  `src/access/index.ts` to evaluate scope against `req.user` + resource ownership. **Largest
  piece** — do only if business needs row-scoping beyond the current `ownOrAdmin`.

### Phase E — MFA & Hardening (spec §44, §68, §94) — optional
- MFA enforcement flag for admin/super_admin; sensitive-change re-authentication.
- Payload has no built-in MFA; would need a custom field + TOTP lib.

---

## 3. What NOT to build (already covered)
- Separate custom KPI dashboard — Payload Admin shows counts natively.
- Custom Property/Lead/Customer/Viewing/Project/Location/Media CRUD — Payload Admin owns this
  (per §77 architectural principle).
- Hard-coded `if role === 'admin'` checks — replaced by plugin `getPermissionAccess`.

---

## 4. Definition of Done (superset of spec §76, scoped to what's valuable)
- [x] RBAC core + proxy gate
- [x] All collections RBAC-gated
- [x] User management (suspend/reactivate)
- [ ] Audit logs (Phase A)
- [ ] Effective permissions preview (Phase A)
- [ ] Security center / sessions (Phase A)
- [ ] Reports (Phase B)
- [ ] System settings / flags (Phase C, deferrable)
- [ ] Role scope (Phase D, if required)
- [ ] en/ar labels for new surfaces

---

## 5. Next action
Implement **Phase A** (Audit Logs + Effective Permissions Preview + Security Center) —
it closes the only MVP-critical gaps and the RBAC security checklist items (§39, §93, §97, §101).
Confirm before starting.
