# CRM Module Review — 2026-09-09

Scope reviewed: collections `enquiries`, `lead-activities`, `follow-ups`, `viewing-requests`;
API routes `/api/agent/{leads,activities,follow-ups,viewings}`, `/api/enquiries`, `/api/viewings`;
pages `dashboard/agent/{page,leads,leads/[id],follow-ups,calendar,customers}`; components
`LeadStatusSelect`, `AddActivityForm`, `FollowUpForm`, `FollowUpItem`; plus `src/access/index.ts`,
`src/lib/routeGuard.ts`, `src/lib/dashboard.ts`.

Reference spec: `docs/10-lead-crm-module.md`.

**Not reviewed in depth:** notification delivery (`/api/notifications`, `src/lib/notify.ts`),
customer-facing portal pages, agent performance page, admin reports page.

---

## Critical

### C1. `/api/agent/activities` bypasses access control and never checks lead ownership

`src/app/api/agent/activities/route.ts:46`

```ts
const activity = await payload.create({ collection: 'lead-activities', data: {...}, user })
```

No `overrideAccess` is passed. Payload's local API **defaults to `overrideAccess: true`**
(verified in `node_modules/payload/dist/collections/operations/local/create.js:7`), so
`LeadActivities.create` (`src/collections/LeadActivities.ts:29`) is skipped entirely.

Unlike `/api/agent/follow-ups/route.ts:33-46`, which verifies the lead is assigned to the agent,
this route performs **no ownership check on `lead`**. Any agent can write activities onto any
lead in the system, including leads assigned to another agent.

Fix: add an ownership check (mirror the follow-ups route) and pass `overrideAccess: false`.

### C2. The lead status state machine is trivially bypassable

Two endpoints update lead status with contradictory rules:

| Endpoint | Transition rules | `overrideAccess` |
|---|---|---|
| `PATCH /api/agent/leads/[id]` | Enforces `TRANSITIONS` map, 422 on violation | `false` |
| `POST /api/enquiries/[id]` | **Any of the 8 statuses accepted** | `true` |

`src/app/api/agent/leads/[id]/route.ts:10-19` defines the pipeline guard (`new → contacted →
qualified → …`), but `src/app/api/enquiries/[id]/route.ts:52-57` accepts any value in
`ENQUIRY_STATUSES` with the same ownership check and no transition validation. An agent can move
`new → converted` in a single request to the second endpoint.

`docs/10-lead-crm-module.md` §79 explicitly requires: "Do not permit arbitrary transitions from UI."

Fix: make `/api/agent/leads/[id]` the only status endpoint; reduce `/api/enquiries/[id]` to
internal-notes updates only.

### C3. Most CRM write paths never set `overrideAccess: false`

Scan of every route that writes via the local API:

| Route | Local writes | `overrideAccess: false` |
|---|---|---|
| `api/agent/activities` | 1 | **0** |
| `api/agent/viewings/[id]` | 1 | **0** |
| `api/viewings/[id]` | 1 | **0** |
| `api/viewings` | 1 | **0** |
| `api/enquiries` | 1 | **0** |
| `api/enquiries/[id]` | 1 | **0** |
| `api/agent/leads/[id]` | 1 | 3 |
| `api/agent/follow-ups` | 2 | 3 |
| `api/agent/availability` | 2 | 2 |

`src/lib/routeGuard.ts:11-17` states the collection `access` functions are "the AUTHORITATIVE
authorization". For the routes marked **0**, they are not consulted at all. The route-level
role check is the only thing standing between a caller and the data.

---

## Structural / data model

### S1. Viewings are not linked to leads

`viewing-requests` has `customer`, `property`, `assignedAgent` — but **no `lead` relationship**
(spec §110: "A viewing should reference lead, customer, property, agent").

`leads/[id]/page.tsx:105` works around this by querying viewings by **property**:

```ts
where: { property: { equals: Number(lead.property?.id ?? lead.property) } }
```

Two consequences:
- It lists **other customers' viewings** for the same property and renders their names (line 227).
- It misses viewings the same customer made for a *different* property.

### S2. Lead assignment does not exist anywhere

`assignedAgent` is set only at creation, copied from `property.assignedAgent`
(`src/app/api/enquiries/route.ts:76-81`). There is no admin assignment UI and no assignment API
(verified: no write to `assignedAgent` outside creation in any route or dashboard page).

Spec §29/§30 ("MVP: Manual assignment — Admin assigns lead to an agent") is unimplemented.
Assignment can only be changed in the Payload admin panel.

### S3. Admins are treated as agents, and unassigned leads are invisible

These pages hardcode `assignedAgent: { equals: user.id }` with no admin branch:

- `agent/leads/page.tsx:65`
- `agent/page.tsx:55` (`const assigned = { assignedAgent: { equals: user.id } }`)
- `agent/customers/page.tsx:55`
- `agent/calendar/page.tsx:33`

Spec §67 says admin can "View all leads". More importantly, a lead created on a property with
no agent gets `assignedAgent = undefined` and therefore **appears in nobody's dashboard**.
Spec §56 wants an admin notification for unassigned leads; there is no such notification either.

### S4. `reference` is never generated for enquiries or viewings

`enquiries.reference` (`Enquiries.ts:324`) and `viewing-requests.reference`
(`ViewingRequests.ts:203`) are `unique` + `readOnly` fields with **no generator**.
Properties and projects do have one (`src/hooks/property.hooks.ts:33`,
`src/hooks/project.hooks.ts:16` → `generateReference('PROP'/'PRJ', …)`).

Result: `reference` is always null and every screen falls back to `Lead #<id>`
(`leads/page.tsx:92`, `leads/[id]/page.tsx:121`, and the new follow-up lead picker).
Spec §7 requires `LEAD-000001`, never reused.

### S5. Follow-up orphans (fixed today, no backfill)

`FollowUpForm` never sent `lead`, so all dashboard-created follow-ups had `lead = null`.
Fixed in this session; **existing rows remain orphaned** and cannot be re-linked automatically.

---

## Correctness bugs

### B1. Agent reschedule has no double-booking check

`/api/agent/viewings/[id]` `reschedule` (line 80-87) validates only that the date is in the
future. `/api/viewings/[id]` (customer path, line 131-157) *does* run the per-property per-day
conflict check. An agent rescheduling can therefore create two active viewings on one day.

### B2. No viewing state machine

Both viewing endpoints map an action straight to a status with no check of the current status.
You can `complete` a `cancelled` viewing, `confirm` a `completed` one, and — because the customer
branch (`/api/viewings/[id]:89-100`) only validates role + action, never current status — a
customer can cancel or reschedule an already `completed`/`cancelled` viewing, re-firing
notifications each time.

`pending_confirmation` exists in the enum but no code path ever produces it.

### B3. Dashboard duplicate KPI

`agent/page.tsx:87-93`:

```ts
const newLeads = leads.series.find((item) => item.label === 'new')?.value ?? 0
const uncontacted = newLeads
```

"New leads" and "Uncontacted leads" render the same number and both link to
`leads?status=new`.

### B4. Customers page "Latest message" is arbitrary

The leads query at `agent/customers/page.tsx:52-61` has **no `sort`**, so
`_lastMsg = myLeads[0]?.message` (line 86) is whatever row came back first, not the latest.

### B5. Customers page excludes guest leads and does N+1 queries

Only leads with a `customer` id are collected (line 66-69); guest enquiries
(`guestName`/`guestEmail`) never appear. Then one `findByID` per distinct customer (line 71-77),
on top of a 1000-row unpaginated scan.

### B6. `FollowUps.afterChange` double-writes

`FollowUps.ts:40-51` performs a second `payload.update` inside `afterChange` just to stamp
`completedAt`. The PATCH handler could set it in the same write.

### B7. Follow-up `overdue` is never persisted

Computed at query time in `followUpBuckets()` and recomputed client-side in `FollowUpItem`.
No job ever writes `status: 'overdue'`, so you cannot report on "was overdue at completion".

### B8. Minor model gaps vs spec

- No `assigned` status in `enquiries`, though `agent/page.tsx:25` has a badge for it (spec §10).
- Follow-ups have no `type` (spec §41) and no `assignedTo` (only `agent`).
- No `lostReason` / `lostAt` / `convertedAt` fields (spec §60, §63).
- No duplicate detection (spec §46-49).

---

## Suggested fix order

1. **C1, C2, C3** — access-control and transition bypasses (small, high impact).
2. **S3** — admin sees all; unassigned-lead queue. Unblocks orphaned leads.
3. **S4** — add a `generateReference('LEAD', …)` beforeChange hook + backfill.
4. **S1, S2** — add `lead` relationship to viewings; build admin assignment.
5. **B1–B5** — conflict check, viewing state machine, KPI fix, sort fix.
6. **B6–B8** — cleanup and spec gaps.
