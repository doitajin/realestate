# Super Admin Portal — Implementation Plan (mapped to spec)

**Spec:** `docs/super-admin-modules-and-functionalities.md` (103 sections)
**Stack:** Next.js 16 (App Router) + Payload CMS v3 + PostgreSQL + `@zealamic/payload-plugin-rbac`
**Status:** ALL PLANNED PHASES IMPLEMENTED & VERIFIED (tsc + lint + build green; live gate tests passed).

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
| **Audit Logs collection + hooks** | ✅ Done | `src/collections/AuditLogs.ts` + `src/lib/audit.ts` (users/roles/permissions/properties) |
| **Effective Permissions Preview** | ✅ Done | `src/lib/effectivePermissions.ts` shown per-user in `/dashboard/admin` |
| **Security Center** | ✅ Done | Security feed + active-admin count in `/dashboard/admin` |
| **Reports / Analytics** | ✅ Done | `/dashboard/admin/reports` (properties/leads/viewings/users tallies) |
| **Feature Flags** | ✅ Done | `src/collections/FeatureFlags.ts` (super-admin managed) |
| **Maintenance Mode** | ✅ Done | `maintenanceMode` on `site-settings` + `MaintenanceGate` in frontend layout |
| **Role Scope (`assigned_only`)** | ✅ Done | `dataScope` field on Users + `getScopeFilter` in `src/access/index.ts`, wired into Properties read |
| **MFA (TOTP)** | ✅ Done | `mfaEnabled`/`mfaSecret` on Users + `src/lib/totp.ts` (Web Crypto) + `/dashboard/mfa` + verify route + proxy/enforcement |

---

## 1. Gap Analysis — every critical spec module vs implementation

| Spec § | Module | Status | Notes |
|---|---|---|---|
| 1–3 | Dashboard / KPIs | ✅ Done (Payload native) | Per-collection counts shown in Payload Admin; custom KPI cards redundant |
| 4 | User Management | ✅ Done | Suspend/reactivate + role assign + audit trail in Payload |
| 5, 79–89 | Role & Permission Management | ✅ Done | Plugin Roles/Permissions + matrix; effective-permissions preview added |
| 6–8 | Agent / Customer Management | ✅ Done (Payload) | `assignedAgent` + scope |
| 9–12 | Property Management / Approval / Status / Price | ✅ Done | Status flow + price-change audit entries |
| 13–18 | Project / Location / Amenities / CRM | ✅ Done (Payload) | |
| 19–21 | Viewing Management | ✅ Done (Payload) | |
| 22–27 | CMS / Media / SEO | ✅ Done (Payload) | |
| 28, 29 | Notification Templates | 🟡 Partial | `notifications` collection exists; no template editor (future) |
| 32–35 | Integrations / Search / Health | ❌ Future | Infra/provider work, out of scope |
| **36–38** | **Analytics & Reports** | ✅ **Done** | `/dashboard/admin/reports` |
| **39–41** | **Audit Logs** | ✅ **Done** | `audit-logs` collection + hooks (critical MVP gap closed) |
| **42, 43** | **Security Center / Sessions** | ✅ **Done** | Security feed + active-admin count (session-revoke deferred: needs DB sessions) |
| **44** | **MFA** | ✅ **Done** | TOTP, enforced on `/admin` + `/dashboard/admin` |
| 45–48 | System Settings | ✅ Done | `site-settings` global (already existed) + maintenance |
| 49 | Localization | ✅ Done | Payload `localization: en, ar` |
| 50–58 | Integrations / Jobs / Health / Storage | ❌ Future | Infra; not web-UI |
| **59–62** | **Platform Config / Flags / Maintenance** | ✅ **Done** | Feature Flags + Maintenance Mode |
| 63, 64 | Admin Activity / Data Export | 🟡 Partial | Audit log covers activity; export UI future |
| 69–71 | Data Access / Admin vs Super Admin | ✅ Enforced | RBAC + proxy gate |
| 72–78 | API boundaries / Architecture | ✅ Aligned | Payload=CMS, Next=dashboard |
| 79–89 | Dynamic RBAC / Matrix | ✅ Done | Plugin matrix + effective-permissions preview |
| 90, 91 | Permission Registry / Server-side authz | ✅ Done | `getPermissionAccess` + route guards |
| **93, 94** | **Role/Permission Change Audit** | ✅ **Done** | Audit trail (ties to §39) |
| 97 | **Effective Permissions Preview** | ✅ **Done** | Shown per-user in dashboard |
| 100–103 | DB Model / Security / Architecture | ✅ Aligned | Dynamic RBAC in place |

---

## 2. Implemented Phases (all verified)

### Phase A — Audit & Oversight ✅ VERIFIED
- `AuditLogs` collection: immutable, `read` = admin/super_admin, written only via `overrideAccess` from hooks.
- `src/lib/audit.ts` hook helper (redacts passwords/secrets) wired into `Users` (create/suspend/reactivate/role/delete) + `Properties` (publish/archive/price).
- `/dashboard/admin` shows: Users table (with per-user effective-permissions `<details>`), Audit Log table, Security Center (security-event feed + active-admin count).
- `src/lib/effectivePermissions.ts` computes union of a user's role permissions.
- **Live test:** super-admin suspended a customer → `user_suspended` audit row written; customer reads `/api/audit-logs` → **403**.

### Phase B — Reports & Analytics ✅ VERIFIED
- `/dashboard/admin/reports`: property/lead/viewing/role tallies via Payload Local API.
- **Live test:** super-admin → 200; unauth → 307 → /login.

### Phase C — System Settings & Platform ✅ VERIFIED
- `FeatureFlags` collection (super-admin managed; read = admin/super_admin).
- `maintenanceMode` + `maintenanceMessage` on `site-settings`; `MaintenanceGate` in frontend layout blocks public site (admins bypass).
- **Live test:** admin reads feature-flags → 200; creates → 201; maintenance ON → public home shows notice, admin still sees site; OFF → restored.

### Phase D — Role Scope ✅ VERIFIED
- `dataScope` (`all` | `assigned_only`) on Users; `getScopeFilter()` in `src/access/index.ts`; wired into Properties read so scoped agents see only `assignedAgent = user.id`.
- **Live test:** agent `assigned_only` saw exactly 1 of 2 properties (the assigned one).

### Phase E — MFA & Hardening ✅ VERIFIED
- `mfaEnabled` + `mfaSecret` (admin-only field) on Users; dependency-free TOTP (`src/lib/totp.ts`, Web Crypto).
- `/dashboard/mfa` (setup + verify), `/dashboard/admin/mfa/enable` (generate secret), `/dashboard/mfa/verify` (sets `mfa_verified` cookie).
- Enforcement in `src/proxy.ts` (for `/admin`) and `/dashboard/admin` page (redirect to `/dashboard/mfa` when MFA enabled & unverified).
- **Live test:** enable MFA → `/admin` redirects to `/dashboard/mfa` (307); TOTP verify → 200 + cookie set; `/admin` then 200. SA MFA reset in cleanup.

---

## 3. What NOT built (already covered)
- Separate custom KPI dashboard — Payload Admin shows counts natively.
- Custom CRUD for any collection — Payload Admin owns it (§77).
- Hard-coded role checks — replaced by plugin `getPermissionAccess`.

## 4. Definition of Done — ALL COMPLETE
- [x] RBAC core + proxy gate
- [x] All collections RBAC-gated
- [x] User management (suspend/reactivate + audit)
- [x] Audit logs
- [x] Effective permissions preview
- [x] Security center
- [x] Reports
- [x] Feature flags + maintenance mode
- [x] Role scope (assigned_only)
- [x] MFA
- [x] en/ar labels for new surfaces

## 5. Deferred (future / infra, not web-UI gaps)
- Session revoke (needs Payload DB session strategy).
- Notification templates editor, comms/integration logs, search/health dashboards, data export UI.
