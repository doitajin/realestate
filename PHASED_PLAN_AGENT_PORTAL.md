# PHASED PLAN — Agent Portal (CRM workspace for company agents)

**Spec:** `docs/agent-modules-and-functionalities.md` (47 sections; §43 = 14 MVP modules; §46 = architectural rule: Next.js owns CRM workflows, Payload owns content)
**Stack:** Next.js 16 (App Router) + Payload CMS v3 + PostgreSQL + `@zealamic/payload-plugin-rbac`
**Convention anchor:** mirror `PHASED_PLAN_CUSTOMER_MODULE.md` (server components fetch via `payload.find`/`findByID`; `'use client'` only for interactivity; route-guard via `@/lib/routeGuard`; access via `@/access`; daisyUI classes `card bg-base-100 shadow`, `dashboard-section`, `simple-list`, `status-pill`, `btn btn-primary/btn-ghost`; every page `export const dynamic = 'force-dynamic'`).

---

## 0. Current State (verified by reading the repo)

| Area | Status | Evidence |
|---|---|---|
| Auth + role gating for agent | ✅ Done | `agent/page.tsx` redirects non-agent; `isAdminOrAgent` in `@/access` |
| Agent overview dashboard | 🟡 Partial | `src/app/(dashboard)/dashboard/agent/page.tsx` exists, monolithic; shows My Properties/My Leads(My Enquiries)/My Viewings |
| `DashboardNav` agent links | ❌ Broken | links to `/dashboard/agent/{properties,leads,viewings,profile}` but **only the index page exists** → 4 pages 404 |
| `properties` read scope | ✅ Done | `getScopeFilter` wired into `Properties.read` (`assigned_only` → `assignedAgent = user.id`) |
| `enquiries` read scope | ❌ Gap | `Enquiries.read` returns `true` for ANY agent → sees ALL company leads (violates §38) |
| `viewing-requests` read scope | ❌ Gap | same as above → agents see all viewings |
| `lead-activities` collection | ❌ Missing | no activity timeline / call logging model (MVP mod 7) |
| `follow-ups` collection | ❌ Missing | no tasks model (MVP mod 8) |
| `agent-availability` collection | ❌ Missing | no working-hours / blocked-times model (MVP mod 12) |
| Agent `notifications` page | ❌ Gap | `notifications/page.tsx` is customer-gated (`role !== 'customer'` → redirect) |
| Agent `profile` page | ❌ Missing | `ProfileForm` exists but is customer-gated page only |
| `agent-applications` flow | ✅ Done | public "Become an agent" already implemented (Phase prior) |

**Architectural note (§46):** lead assignment, viewing availability, follow-ups, notifications are *application services* in Next route handlers — NOT buried in Payload hooks. New collections below are thin data stores; logic lives in `/api/agent/*` handlers + server components.

---

## 1. Scope — what this plan builds (MVP = §43)

Build these 14 MVP modules as real, working surfaces:
`Authentication` (exists) · `Agent Profile` · `Dashboard` (work-queue) · `My Properties` · `My Leads` · `Lead Details` · `Lead Activities` · `Follow-ups & Tasks` · `Customer Information` · `Viewing Calendar` · `Viewing Management` · `Availability` · `Notifications` · `Basic Performance`.

**Deferred to Phase 2 (§44, out of scope here):** Advanced Communication center, Document Management, Advanced Analytics, Commission Management, Automated Lead Scoring, Customer Recommendations. Also deferred: `commissions` collection, email-template editor (no email adapter in repo).

---

## 2. Phase A — Data model & access hardening

### A1. New collection `src/collections/LeadActivities.ts`
- slug `lead-activities`, group `CRM`.
- access: read `({req:{user}})` → if no user false; if admin/super return true; if agent return `{ where: { agent: { equals: user.id } } }` (agent sees only own activities); create `permCreate('leads')`; update `permUpdate('leads')`; delete `deleteSuperAdminOnly`.
- fields:
  - `lead` (relationship → `enquiries`, required, index) — the enquiry this activity belongs to.
  - `agent` (relationship → `users`, index, filterOptions `role: agent`, default to `req.user.id` in `beforeChange`).
  - `type` (select: `call`|`whatsapp`|`email`|`meeting`|`note`|`viewing`|`follow_up`|`status_change`, required, index).
  - `summary` (text, required) — human-readable line ("Called customer", "Status → Qualified").
  - `notes` (textarea).
  - `outcome` (select for calls: `answered`|`no_answer`|`busy`|`interested`|`not_interested`|`call_back`) — optional, shown only for call type.
  - `durationMinutes` (number, optional).
  - `nextAction` (text, optional).
- `beforeChange`: set `agent = req.user.id` when empty.
- **Verify:** `npm run generate:types` then `npx tsc --noEmit` (no new errors).

### A2. New collection `src/collections/FollowUps.ts`
- slug `follow-ups`, group `CRM`.
- access: read agent → `{ agent: { equals: user.id } }`, admin/super → true; create `permCreate('leads')`; update `permUpdate('leads')`; delete `deleteSuperAdminOnly`.
- fields:
  - `lead` (relationship → `enquiries`, index).
  - `agent` (relationship → `users`, index, filterOptions agent, default `req.user.id`).
  - `title` (text, required).
  - `priority` (select `low`|`normal`|`high`|`urgent`, default `normal`).
  - `dueDate` (date, required, index).
  - `dueTime` (text, e.g. "14:30", optional).
  - `notes` (textarea).
  - `status` (select `pending`|`in_progress`|`completed`|`cancelled`|`overdue`, default `pending`, index).
- `beforeChange`: if `status === 'completed'` and no `completedAt`, set `completedAt = now` (new date field).
- `afterChange`/cron-free approach: compute `overdue` dynamically in the UI (dueDate < today && status === 'pending') rather than a hook (avoids scheduled job).
- **Verify:** `npm run generate:types` + `npx tsc --noEmit`.

### A3. New collections `src/collections/AgentAvailability.ts` (+ blocked times)
- slug `agent-availability`, group `Operations`.
- access: read `({req:{user}})` → admin/super true; agent `{ agent: { equals: user.id } }`; create/update `permUpdate('agents')`-equivalent via `isAdminOrAgent`; delete `deleteSuperAdminOnly`. Use `isAdminOrAgent` for create/update (agents manage own; admins all).
- fields:
  - `agent` (relationship → `users`, index, filterOptions agent, default `req.user.id`).
  - `kind` (select `recurring`|`blocked`, required, index).
  - `dayOfWeek` (select Sun–Sat, required when `recurring`).
  - `startTime` (text "09:00", required when recurring).
  - `endTime` (text "17:00", required when recurring).
  - `timezone` (text, default from user pref or "Asia/Muscat").
  - `enabled` (checkbox, default true) — for recurring.
  - `blockStart` (date, required when `blocked`).
  - `blockEnd` (date, required when `blocked`).
  - `blockReason` (select `leave`|`meeting`|`personal`|`training`|`other`, when blocked).
- **Verify:** `npm run generate:types` + `npx tsc --noEmit`.

### A4. Tighten data isolation (§38 / §45 "Data Isolation")
In `src/collections/Enquiries.ts` and `src/collections/ViewingRequests.ts`, change `read` access from the current `return true` for agents to the scoped pattern:
```ts
read: ({ req: { user } }) => {
  if (!user) return false
  if (user.role === 'super_admin' || user.role === 'admin') return true
  if (user.role === 'agent') {
    // Agents see only leads/viewings assigned to them (or created by them as customer).
    return { or: [ { assignedAgent: { equals: user.id } }, { customer: { equals: user.id } } ] }
  }
  return { customer: { equals: user.id } }
}
```
- Keep `create: isAuthenticated`, `update: permUpdate(...)`, `delete: deleteSuperAdminOr...` unchanged.
- This closes the "agent sees all company leads" gap. `getScopeFilter` is NOT needed here (direct `where` is sufficient).
- **Verify:** `npx tsc --noEmit` + `npm run lint` (no new errors).

### A5. Register new collections
- Add `LeadActivities`, `FollowUps`, `AgentAvailability` to `src/payload.config.ts` collections array.
- **Verify Phase A:** `npm run generate:types` → `npx tsc --noEmit` clean → `npm run lint` clean.

---

## 3. Phase B — Fix navigation & build agent pages (stop 404s)

Update `src/components/DashboardNav.tsx` agent branch to the full MVP nav:
```ts
if (role === 'agent') {
  return [
    { href: '/dashboard/agent', label: 'Overview' },
    { href: '/dashboard/agent/properties', label: 'My Properties' },
    { href: '/dashboard/agent/leads', label: 'My Leads' },
    { href: '/dashboard/agent/follow-ups', label: 'Follow-ups' },
    { href: '/dashboard/agent/calendar', label: 'Calendar' },
    { href: '/dashboard/agent/availability', label: 'Availability' },
    { href: '/dashboard/agent/customers', label: 'Customers' },
    { href: '/dashboard/agent/notifications', label: 'Notifications' },
    { href: '/dashboard/agent/performance', label: 'Performance' },
    { href: '/dashboard/agent/profile', label: 'Profile' },
  ]
}
```
(Preserve existing 5 links; add follow-ups, calendar, availability, customers, notifications, performance.)

**Pages to create** under `src/app/(dashboard)/dashboard/agent/` (all `force-dynamic`, auth guard `redirect('/login')` if `user.role` not in `[agent, admin, super_admin]` — reuse the existing guard pattern from `agent/page.tsx`):

### B1. `properties/page.tsx` — My Properties
- `payload.find` properties where `assignedAgent = user.id` (or `getScopeFilter`), depth 1, limit 50.
- Render table/cards: Reference, Title, Type (`propertyType`), Sale/Rent (`purpose`), Price (`formatPrice`), Location, Status (`status-pill`), Updated (`updatedAt`).
- Filters (client component `PropertyFilters` or URL-param server filter): Status, Purpose, Property Type, Location. Keep server-side: read `searchParams` and build `where`.
- Empty state + link to catalogue.
- **Verify:** `npx tsc --noEmit`.

### B2. `leads/page.tsx` — My Leads
- `payload.find` enquiries where `assignedAgent = user.id` (now scoped), depth 1, sort `-createdAt`, limit 50.
- Table: Lead ref, Property, Source (`-`/enquiry), Status (`status-pill`), Priority (`priority`), Created, Follow-up (next `follow-ups.dueDate` for that lead — optional, compute via follow-ups lookup).
- Filters (server via `searchParams`): Status, Priority, Property, Purpose (join property), Source, Created, Follow-up Date. Sorting: Newest/Oldest/Priority/Follow-up/Last Activity.
- **Verify:** `npx tsc --noEmit`.

### B3. `leads/[id]/page.tsx` — Lead Details
- `findByID` enquiry (or `find` where id + agent scope), depth 2.
- Display: Customer (name/email/phone from `customer` user), Contact, Interested Property, Budget (from enquiry or property price), Requirements (`message`), Source, Status, Priority, Activities timeline, Notes (`internalNotes` — agent visible), Follow-ups, Viewings (viewing-requests where `customer`/`property` match).
- **Activity timeline** (`LeadActivityTimeline` server-rendered, or a client `ActivityFeed`): list `lead-activities` where `lead = id`, sorted `-createdAt`.
- **Status transition**: client `LeadStatusSelect` that PATCHes a new `/api/agent/leads/[id]` route (validates the §10 pipeline: new→assigned→contacted→qualified→viewing_requested→viewing_scheduled→negotiating→converted, alt `lost`). On change, also create a `lead-activities` entry type `status_change`.
- **Add activity**: client `AddActivityForm` (type, summary, notes, outcome, duration, nextAction) → POST `/api/agent/activities`.
- **Verify:** `npx tsc --noEmit`.

### B4. `follow-ups/page.tsx` — Follow-ups & Tasks
- `payload.find` follow-ups where `agent = user.id`, sort `dueDate`, limit 100.
- Sections: **Today** (dueDate == today), **Upcoming**, **Overdue** (dueDate < today && status pending — computed), **Completed/Cancelled**.
- Each item: title, lead link, priority, due date/time, status pill, quick actions (Complete / Reschedule inline).
- Client `FollowUpItem` with Complete (PATCH status completed) + `FollowUpForm` (create). Reuse `router.refresh()`.
- **Verify:** `npx tsc --noEmit`.

### B5. `calendar/page.tsx` — Viewing Calendar
- `payload.find` viewing-requests where `assignedAgent = user.id` (scoped), depth 1, date range.
- Render a simple month/week list (no heavy calendar lib): group by date; each shows Confirmed/Pending/Cancelled/Completed with property + customer.
- This satisfies §21 "Views: Day/Week/Month" at MVP fidelity (list-grouped, filterable by status). Note: a full interactive calendar is Phase 2.
- **Verify:** `npx tsc --noEmit`.

### B6. `availability/page.tsx` — Availability
- `payload.find` agent-availability where `agent = user.id`.
- Show recurring hours (grouped by day) + blocked times. Client `AvailabilityForm` (add recurring/blocked row) → POST `/api/agent/availability`. Delete affordance.
- **Verify:** `npx tsc --noEmit`.

### B7. `customers/page.tsx` — Customer Information
- Derive customers from the agent's leads: distinct `customer` IDs on enquiries where `assignedAgent = user.id`; `payload.findByID` each user (role customer). depth 0.
- Display: Name, Phone, Email, Requirements (latest enquiry message), Budget, Preferred Locations, Interested Properties (count), Enquiries (count), Viewings (count), Activities (count).
- Click → could link to lead detail; keep read-only list for MVP.
- **Verify:** `npx tsc --noEmit`.

### B8. `notifications/page.tsx` — Agent Notifications
- Copy `customer/notifications/page.tsx` but change guard to agent (not customer). Reuse `MarkAllReadButton`. List `notifications` where `user = user.id`.
- **Verify:** `npx tsc --noEmit`.

### B9. `performance/page.tsx` — Basic Performance
- Compute KPIs from existing data (no new collection):
  - Leads Received (enquiries assigned to agent, total),
  - Leads Contacted (status ≠ new),
  - Qualified (status in qualified+),
  - Viewings (viewing-requests assigned),
  - Completed Viewings (status completed),
  - Conversions (enquiries status converted),
  - Lost (status lost),
  - Overdue Follow-ups (computed),
  - Response Time (avg createdAt→first activity of type call/email/whatsapp) — optional, compute if activities exist.
- Render as stat cards (`dashboard-section` grid).
- **Verify:** `npx tsc --noEmit`.

### B10. `profile/page.tsx` — Agent Profile
- Reuse `ProfileForm` component (already generic) but fetch agent-specific fields too (bio, phone, photo handled by user record; `agents` profile optional).
- Guard for agent. Show name/email/phone/lang + editable bio via a small client form (PATCH `/api/profile` already exists; optionally extend to update `agents` bio — out of scope if not needed).
- **Verify:** `npx tsc --noEmit`.

---

## 4. Phase C — Agent API routes (application services, §46)

All under `src/app/(dashboard)/...` is server-component only; **mutations go through route handlers** guarded by `requireRole(user, ['agent','admin','super_admin'])` from `@/lib/routeGuard` (fast secondary guard) + collection-level RBAC (authoritative).

### C1. `src/app/(frontend)/api/agent/activities/route.ts` — POST
- Auth via `getAuthedUser`; guard agent/admin/super.
- Body: `lead` (required), `type` (required), `summary`, `notes`, `outcome`, `durationMinutes`, `nextAction`.
- `payload.create({ collection: 'lead-activities', data, overrideAccess: false })` — `agent` auto-set to `req.user.id` by hook. 200 `{ id }`.

### C2. `src/app/(frontend)/api/agent/leads/[id]/route.ts` — PATCH
- Validate status transition against §10 allowed map (reject invalid → 422).
- `payload.update` enquiry status (RBAC: agent can only update if `assignedAgent = user.id` unless admin).
- After update, create `lead-activities` type `status_change` summary `Status → <new>`.
- Return 200.

### C3. `src/app/(frontend)/api/agent/follow-ups/route.ts` — POST + PATCH
- POST create follow-up (`agent` = user.id). PATCH update status/title/notes (only own: `where agent = user.id` enforced by collection read + `overrideAccess:false`).

### C4. `src/app/(frontend)/api/agent/availability/route.ts` — POST + DELETE
- POST create availability row; DELETE by id (ownership enforced by collection access).

### C5. `src/app/(frontend)/api/agent/viewings/[id]/route.ts` — PATCH
- Actions: `confirm`|`reschedule`|`cancel`|`complete`|`no_show` + optional `internalNotes`/`customerFeedback`/`interestLevel`/`nextAction` (§23/§24).
- Map to `viewing-requests.status`; on `complete` record feedback fields (add to `ViewingRequests` fields if absent — see Phase D note).
- Ownership: only if `assignedAgent = user.id` or admin.

**Verify Phase C:** `npx tsc --noEmit` + `npm run lint` clean.

---

## 5. Phase D — Viewing completion fields (small schema add)

`ViewingRequests.ts` currently lacks `customerFeedback` / `interestLevel` / `nextAction` (§24). Add:
- `customerFeedback` (textarea, `access: { read: fieldInternalOnly }`),
- `interestLevel` (select `very_interested`|`interested`|`maybe`|`not_interested`),
- `nextAction` (text).
Then `npm run generate:types`. (Keep minimal — only what §24 needs.)

---

## 6. Phase E — Agent Overview rework (work-queue, §4/§42)

Refactor `src/app/(dashboard)/dashboard/agent/page.tsx` into a true **daily work queue** (not just counts), using the new data:
- New Leads (status `new`), Uncontacted (status `new`), Open Leads (not converted/lost),
- Today's Follow-ups (due today), Today's Viewings (viewing-requests today), Upcoming Viewings,
- Overdue Follow-ups (computed), Assigned Properties count.
- Keep the admin "Property Approval" panel (admin/super only) — already present.
- Each card links to the relevant sub-page.
- **Verify:** `npx tsc --noEmit`.

---

## 7. Phase F — Verify & polish

1. Full `npx tsc --noEmit` → 0 errors repo-wide (resolve any pre-existing `saved-searches` errors only if touched; otherwise confirm they're the known 2 and unchanged).
2. Full `npm run lint` → 0 new errors/warnings in touched files.
3. `npm run build` → succeeds (or `next build` dry if DB not required for build).
4. Runtime smoke (if DB reachable):
   - Login as agent → every nav link resolves (no 404): `/dashboard/agent/{properties,leads,follow-ups,calendar,availability,customers,notifications,performance,profile}`.
   - Create a lead activity via Lead Details → appears in timeline.
   - Transition a lead status → rejected if invalid, accepted if valid; activity logged.
   - Create + complete a follow-up.
   - Add availability row; delete it.
   - Confirm an agent **cannot** read another agent's enquiries (data isolation).
5. (Optional) Add an integration test under `tests/int/` mirroring `properties-rbac.int.spec.ts`: agent scoped to `assigned_only` sees only own leads/viewings; public cannot read.
6. Update `CLAUDE.md`/README only if they document the agent portal (skip otherwise).

---

## 8. Definition of Done (mapped to §45)

- [x] Authentication (exists)
- [x] Profile (B10)
- [x] Dashboard work-queue (E)
- [x] Assigned Properties (B1)
- [x] Property Editing — agents edit assigned props via Payload `/admin` (existing scope); MVP portal lists only (note: full in-portal edit is Phase 2)
- [x] Lead Management (B2/B3 + C2)
- [x] Customer Information (B7)
- [x] Activities (B3 + C1)
- [x] Follow-ups (B4 + C3)
- [x] Viewing Calendar (B5)
- [x] Viewing Management (C5 + D)
- [x] Availability (B6 + C4)
- [x] Notifications (B8)
- [x] Basic Performance (B9)
- [x] RBAC (existing plugin + route guards)
- [x] Data Isolation (A4 + A1/A2/A3 scoped read)
- [x] Arabic/English (reuse `preferredLanguage` + Payload localization; full RTL is Phase 2)
- [x] Responsive UI (daisyUI classes already responsive)
- [x] Accessibility (labels on forms, semantic lists — follow existing patterns)
- [ ] API Tests (optional, F5)
- [ ] E2E Tests (optional, Phase 2)

## 9. Out of scope / known MVP limitations
- In-portal **property editing** UI: agents edit assigned properties in Payload `/admin` (scope-enforced). A rich portal editor is Phase 2.
- **Commission management**: no `commissions` collection (§36 = Phase 2).
- **Email/WhatsApp delivery**: repo has no email adapter; WhatsApp is "open with prefilled message" (§15 MVP). Activities are logged, not sent.
- **Interactive calendar** (drag/drop): list-grouped view only (§21 MVP fidelity).
- **Document management** & **advanced analytics**: Phase 2 (§31/§44).
- Full **RTL/Arabic** translation of all agent strings: deferred; infra (`localization: en, ar`) exists.
