# Dashboard — daisyUI Redesign

Scope: all pages under `src/app/(dashboard)/` and the components that serve them.

> Mirror of `FRONTEND_REDESIGN.md` but for the authenticated dashboard (agent / customer / admin).

## Dashboard Pages

### Shell
- `(dashboard)/layout.tsx`

### Account (all roles)
- `dashboard` (overview)
- `dashboard/profile`
- `dashboard/mfa` → `mfa/verify` (route), `MfaClient`

### Admin
- `dashboard/admin`
- `dashboard/admin/mfa/enable` (route)
- `dashboard/admin/mfa/reset` (route)
- `dashboard/admin/notification-templates`
- `dashboard/admin/reports`

### Agent
- `dashboard/agent`
- `dashboard/agent/availability`
- `dashboard/agent/calendar`
- `dashboard/agent/customers`
- `dashboard/agent/follow-ups`
- `dashboard/agent/leads`
- `dashboard/agent/leads/[id]`
- `dashboard/agent/notifications`
- `dashboard/agent/performance`
- `dashboard/agent/profile`
- `dashboard/agent/properties`

### Customer
- `dashboard/customer`
- `dashboard/customer/enquiries`
- `dashboard/customer/enquiries/[id]`
- `dashboard/customer/notifications`
- `dashboard/customer/profile`
- `dashboard/customer/saved-searches`
- `dashboard/customer/viewings`
- `dashboard/customer/viewings/[id]`

**25 pages** + **3 action routes** (`mfa/verify`, `admin/mfa/enable`, `admin/mfa/reset`).

## Components Used by Dashboard

### Shell (from layout)
- `Header` (receives `user`)
- `Footer`
- `DashboardNav` (receives `role`, `name`)
- `ExtensionHydrationFix`
- `ThemeInitScript`

### Shared with Frontend
- `PageHeader`
- `EmptyState`
- `StatCard` (+ `StatGrid`)
- `ExportBar`
- `ProfileForm`
- `SaveSearchForm`
- `MarkAllReadButton`

### Dashboard-specific — Admin
- `AINotConfiguredNotice`
- `AISecretField`
- `AIStatusPanel`
- `ColorPicker`
- `IconPicker`
- `PropertyLocationPicker`
- `RbacFieldsNote`

### Dashboard-specific — Agent
- `AddActivityForm`
- `AvailabilityForm`
- `FollowUpForm`
- `FollowUpItem`
- `LeadStatusSelect`
- `SubmitPropertyButton`

### Dashboard-specific — Root
- `ReviewProperty`
- `TemplatePreview`
- `SavedSearchDeleteButton`
- `ViewingActions`
- `UserStatusToggle`

> Note: `calendar`, `performance`, `agent/notifications`, `mfa`, and the `[id]` detail pages do not import `@/components` (rendered inline or via lib helpers).

## Comparison with FRONTEND_REDESIGN.md

| Area | Frontend `(frontend)` | Dashboard `(dashboard)` |
| --- | --- | --- |
| Page count | 22 | 25 (+ 3 action routes) |
| Shell layout | `(frontend)/layout.tsx` | `(dashboard)/layout.tsx` |
| Nav component | `Header` + `Footer` + (`LogoutButton`, `ThemeToggle` in header) | `Header` + `Footer` + `DashboardNav` |
| Shared shell utils | `MaintenanceGate`, `ExtensionHydrationFix`, `ThemeInitScript`, `Toast` | `ExtensionHydrationFix`, `ThemeInitScript` (no `MaintenanceGate`) |
| Shared components | `PageHeader`, `EmptyState`, `StatCard`, `SortSelect`, `Pagination`, `Skeleton`, `Icon`, `FormField`, `FormGrid`, `SaveSearchForm`, `ProfileForm` | `PageHeader`, `EmptyState`, `StatCard`, `ExportBar`, `SaveSearchForm`, `ProfileForm`, `MarkAllReadButton` |
| Cards | `PropertyCard`, `LocationCard`, `AgentCard`, `DeveloperCard`, `ProjectCard`, `ProjectEnquiryCard` | none (lists use `ExportBar` / inline tables) |
| Forms | `EnquiryForm`, `ViewingRequestForm`, `SaveSearchForm`, `ProfileForm`, `FormField`, `FormGrid` | `ProfileForm`, `SaveSearchForm`, `AvailabilityForm`, `FollowUpForm`, `AddActivityForm`, `FollowUpItem`, `LeadStatusSelect`, `SubmitPropertyButton`, admin field editors |
| Detail views | `PropertyGallery`, `PropertyActionTabs`, `ProjectGallery`, `ProjectTimeline`, `ShareButtons`, etc. | `ReviewProperty`, `TemplatePreview`, `ViewingActions` |
| Role scopes | public / auth / marketing | agent / customer / admin (RBAC via `DashboardNav role`) |
| Theme source | backend-driven (`themeToCssVars`) | same backend-driven override |

### Key differences
- Dashboard has **no marketing/poly pages** and **no property/project/location browse** — it is operational (leads, viewings, enquiries, performance, admin).
- Dashboard introduces **role-scoped navigation** (`DashboardNav`) instead of the public `Header` nav menu.
- Dashboard-specific building blocks: `ExportBar`, `MarkAllReadButton`, `UserStatusToggle`, `ReviewProperty`, `TemplatePreview`, `ViewingActions`, plus the `admin/` and `agent/` component folders.
- Frontend-only components not used in dashboard: `PropertyCard`, `LocationCard`, `AgentCard`, `DeveloperCard`, `ProjectCard`, `SearchBar`, `Reveal`, `MaintenanceGate`, `Toast`, `ThemeToggle`, `LogoutButton`, galleries, `ShareButtons`, `ListingAssistant`, etc.

## Redesign Notes
- Apply daisyUI 5 theme + design tokens consistently (same tokens as frontend).
- Convert tables/lists to daisyUI `table` / `card` / `list`; forms to `fieldset`/`label` + `input`/`select`/`textarea`; feedback to `alert`/`toast`; nav to `DashboardNav` as a `menu`/`tabs` sidebar.
- Reuse the shared `PageHeader`, `EmptyState`, `StatCard`, `ExportBar` exactly as the frontend uses them to keep parity.
- Keep dashboard components consistent with the frontend where the component is shared; the agent/admin-specific components are dashboard-only.
