# Rating & Review Management Module

**Project:** Real Estate Listing Portal (Oman)
**Stack:** Next.js 16 · Payload CMS 3.88 · PostgreSQL · daisyUI 5 · next-intl (en/ar)
**Document:** 17 — Rating & Review Management
**Version:** 1.1 (plan + implementation status)
**Date:** 2026-09-07

> **Implementation status (2026-09-07):**
> - **Phase A — Core (COMPLETE):** `reviews` collection, hooks (target/eligibility/moderation/aggregate resync), `reviewEligibility.ts`, `reviewShared.ts` (`recomputeRatingSummary`), `reviewFields.ts` (`ratingSummaryField`), `ratingSummary` tabs on `Properties`, `Projects`, `Users` (agent-only), payload config registration, i18n label blocks, hand-written migration `20260907_180000.ts`, and `generate:types`.
> - **Phase B — Public read + write (COMPLETE):** All review UI components and API routes built and type-clean. **B4 wiring done** — `ReviewSection` is now rendered on property detail (`PropertyDetail.tsx`) and project detail (`ProjectDetail.tsx`); agent ratings show on the `AgentCard` in the agents listing. **B5 JSON-LD `AggregateRating` done** — `src/lib/reviewJsonLd.ts` injected into both detail components (relative-URL `Residence`/`Product` blocks, skipped when no ratings).
> - **Phase C — Admin queue & engagement (STARTED):** **C1 moderation dashboard DONE** — `src/app/(dashboard)/[locale]/dashboard/admin/reviews/page.tsx` (admin-guarded; status tabs + counts; pagination; per-row Approve/Reject/Flag with optional note; bulk actions) backed by server actions `moderateReview`/`bulkModerate` calling `payload.update` with `overrideAccess`+`user`, so hooks recompute aggregates, stamp moderation, and write `review_*` audit. Client table in `src/components/admin/ReviewsQueue.tsx`. Linked from the admin Quick Action Matrix. **C5 audit actions were done in Phase A.** Remaining: C2 "rate your experience" notification, C3 helpful votes, C4 agent responses + `reviews` in `agentVisibleSlugs`.
> - **Tests (NOT STARTED):** `tests/int/reviews.int.spec.ts`, `tests/e2e/reviews.e2e.spec.ts`.
> - **Note:** actual file names differ slightly from §12 — aggregate logic lives in `src/lib/reviewShared.ts` (not `reviewAggregate.ts`); UI container is `ReviewSection.tsx` (not `ReviewList.tsx`); agent target uses the `users` collection (not `Agents.ts`). Run `npm run payload migrate` to apply `20260907_180000.ts` before first use.
> - **API routing decision:** review API routes live at `src/app/api/reviews/*` (NOT under `[locale]/api`). Reason: `src/proxy.ts` excludes `/api` from the next-intl middleware matcher, so `[locale]/api/...` routes only resolve at `/{locale}/api/...`, not `/api/...`. The `ReviewSection` client component fetches `/api/reviews` (matching `FavoriteButton`'s `/api/favorites` convention), which only works against the non-locale path. `src/app/api/*` is the repo's working non-localized API location (see `ai/`, `qdrant-sync/`, `pwa-icon/`).

---

## 1. Purpose

Add a trust layer to the portal: verified customers can rate and review the three public-facing catalog entities — **Properties**, **Agents**, and **Projects** — with a per-entity criteria breakdown, behind an admin moderation queue.

Today the codebase has **no rating system at all**. A grep across `src/` and `docs/` for `rating` returns nothing; every `review` hit refers to the *property submission* approval workflow (`ReviewProperty.tsx`, `api/properties/review/route.ts`, `Properties.status: draft → review → published`), which is a different concern and must not be conflated with this module.

---

## 2. Locked Decisions

| # | Decision | Choice |
|---|---|---|
| D1 | Who can review | **Verified customers only** — `role: 'customer'` with a real, completed interaction with the target |
| D2 | Publication model | **Admin approval queue** — `pending → approved / rejected / flagged` |
| D3 | Score model | **1–5 overall + per-target criteria** (different criteria set per entity) |
| D4 | Scope | **Properties, Agents, Projects only.** Developers/locations are deliberately deferred; schema is additive so they can be bolted on later |

---

## 3. Existing Integration Points

Verified in the codebase — the plan hooks into these rather than inventing new concepts.

| Concern | Current state | Used by this module |
|---|---|---|
| Auth / roles | `users.role`: `customer \| agent \| admin \| super_admin` (`src/access/index.ts`) | Eligibility + access matrix |
| Access helpers | `ownWrite`, `isAuthenticated`, `fieldAdminOnly`, `deleteSuperAdminOnly`, `agentOwnedRead` | Review CRUD access |
| Customer-owned pattern | `Favorites.ts` — `customer` relationship auto-set in `beforeChange`, `read` scoped to owner | Template for `reviews` |
| Proof of interaction | `viewing-requests.status` includes **`completed`**; has `customer`, `property`, `assignedAgent` | Primary eligibility signal |
| Proof of interaction | `enquiries.status` includes `qualified`, `viewing_scheduled`, `negotiating`, `converted`; has `customer`, `property`, `project`, `assignedAgent` | Secondary eligibility signal |
| Property → project | `properties.project` (relationship, indexed) | Project eligibility via a unit viewing |
| Property → agent | `properties.assignedAgent` → `users` (role agent), plus `properties.agent` | Agent eligibility resolution |
| Hooks convention | `src/hooks/{property,project,qdrant}.hooks.ts` | New `src/hooks/review.hooks.ts` |
| Migrations | Hand-written raw SQL in `src/migrations/YYYYMMDD_HHMMSS.ts` (see `20260903_223000.ts` for `CREATE TABLE` style) | New migration |
| i18n | Flat keys `collections.<slug>.{labels,group,fields,tabs,options}.*` in `collections.en.json` / `collections.ar.json`, unflattened by `src/i18n/index.ts` | New label block |
| Notifications | `notifications` + `notification-templates` collections | "Rate your experience" prompt |
| Audit | `src/lib/audit.ts` with a typed `AuditAction` union | New `review_*` actions |
| Tests | `tests/int/*.int.spec.ts` (vitest) and `tests/e2e/*.e2e.spec.ts` (playwright) | New specs |

---

## 4. Data Model

### 4.1 New collection: `reviews`

Slug `reviews`. **Not localized** — a review is authored once in one language; translating user-generated content is out of scope.

| Field | Type | Notes |
|---|---|---|
| `customer` | relationship → `users` | required, indexed, `admin.readOnly`, auto-set from `req.user` |
| `targetType` | select `property \| agent \| project` | required, indexed, drives which FK is populated |
| `property` | relationship → `properties` | indexed, `admin.condition` on `targetType === 'property'` |
| `agent` | relationship → `agents` | indexed, see **D5** below |
| `project` | relationship → `projects` | indexed, `admin.condition` |
| `overall` | number, `min: 1, max: 5` | required, indexed. Integer steps in v1 |
| `title` | text | optional, max 120 |
| `comment` | textarea | required, min 20 / max 1000 chars |
| `propertyCriteria` | group: `value`, `location`, `condition`, `accuracy` | number 1–5, shown/required when `targetType === 'property'` |
| `agentCriteria` | group: `responsiveness`, `knowledge`, `professionalism` | number 1–5, when `targetType === 'agent'` |
| `projectCriteria` | group: `value`, `amenities`, `constructionQuality`, `location` | number 1–5, when `targetType === 'project'` |
| `status` | select `pending \| approved \| rejected \| flagged` | default `pending`, indexed, **write = admin only** |
| `moderationNote` | textarea | `fieldAdminOnly` |
| `moderatedBy` | relationship → `users` | `fieldAdminOnly`, readOnly, set by hook |
| `moderatedAt` | date | `fieldAdminOnly`, readOnly, set by hook |
| `verifiedInteraction` | checkbox | computed, readOnly — true when created against a qualifying enquiry/viewing |
| `sourceEnquiry` | relationship → `enquiries` | set server-side, `fieldAdminOnly` write |
| `sourceViewing` | relationship → `viewing-requests` | set server-side, `fieldAdminOnly` write |
| `helpfulCount` | number | default 0, indexed — Phase C |
| `response` | group: `body`, `respondedBy`, `respondedAt` | staff/agent public reply — Phase C |

### 4.2 Why three typed FK columns instead of one polymorphic relationship

Payload supports `relationTo: ['properties','agents','projects']`, but in Postgres that creates a **`reviews_rels` join table** (verified in `@payloadcms/drizzle/dist/schema/build.js` — polymorphic and `hasMany` relationships go into a `_rels` table; only single-target relationships get a plain `<name>_id` column).

Three nullable, indexed FK columns give us:

- direct indexes for the "all approved reviews for property X" read path;
- a clean **composite unique index** `(customer_id, property_id)` etc. to enforce one-review-per-user-per-target at the DB level;
- no polymorphic join in the aggregate recompute query;
- zero usage of polymorphic relationships anywhere in this codebase today — no precedent to follow.

Cost: a `beforeValidate` hook must assert *exactly one* of `property` / `agent` / `project` is set and matches `targetType`. That is ~10 lines.

### 4.3 D5 — Agent target: `agents` (profile) vs `users`

**Recommendation: target the `agents` collection.**

- `Agents` is the presentation entity (localized `name`, `bio`, `photo`) and is where the rating aggregate naturally lives.
- Keeps rating fields off the `users` auth collection, which already carries roles, RBAC tabs, MFA and field-level access.
- Eligibility still works: resolve `agents.user` against `viewing-requests.assignedAgent` / `enquiries.assignedAgent`.

Caveat: the public agents listing (`src/app/(frontend)/[locale]/agents/page.tsx`) currently queries **`users`**, not `agents`. Flipping to `agents` requires that page to resolve the profile (one extra `find` on `agents` where `user in [...ids]`, or a `depth` join) so it can render the aggregate.

**Alternative (lower risk, dirtier):** target `users` — every existing FK already points there, but rating aggregates then pollute `Users`. If chosen, only §4.3 and the aggregate field placement change; everything else in this plan is identical.

### 4.4 Denormalized aggregates (read path)

Adding rating fields to the target documents avoids an aggregate query on every page render.

**On `properties`** (new group `ratingSummary`, all `admin.readOnly`, recomputed by hook):
`ratingAverage` (number, 1 decimal, indexed), `ratingCount` (number, indexed), `ratingDistribution` (json — `{ "1": n, "2": n, ... }`), plus criteria averages `ratingValue`, `ratingLocation`, `ratingCondition`, `ratingAccuracy`.

**On `projects`:** `ratingAverage`, `ratingCount`, `ratingDistribution`, plus `ratingValue`, `ratingAmenities`, `ratingConstruction`, `ratingLocation`.

**On `agents`:** `ratingAverage`, `ratingCount`, `ratingDistribution`, plus `ratingResponsiveness`, `ratingKnowledge`, `ratingProfessionalism`.

Recompute is triggered by `afterChange` / `afterDelete` hooks on `reviews`, writing with `overrideAccess: true` and `context: { skipRatingRecalc: true }` to prevent recursion. Only reviews with `status: 'approved'` count.

---

## 5. Eligibility Rules (D1)

Enforced server-side in a `beforeValidate` hook — **not** in the UI. A customer qualifies to review a target if any of the following holds:

| Target | Qualifying interaction |
|---|---|
| **Property** | A `viewing-requests` row with `customer = me`, `property = target`, `status = 'completed'` **or** an `enquiries` row with `customer = me`, `property = target`, `status ∈ {viewing_scheduled, negotiating, converted}` |
| **Agent** | A `viewing-requests` row with `customer = me`, `status = 'completed'`, and `assignedAgent` resolving to that agent's `user` **or** an `enquiries` row with `customer = me`, `assignedAgent` = that agent's user, `status ∈ {qualified, negotiating, converted}` |
| **Project** | An `enquiries` row with `customer = me`, `project = target`, `status ∈ {contacted, qualified, viewing_scheduled, negotiating, converted}` **or** a completed viewing on any property whose `project = target` |

The first matching source is stored in `sourceEnquiry` / `sourceViewing` and sets `verifiedInteraction: true`, giving the moderation queue an auditable provenance trail.

**One review per customer per target.** Enforced by (a) a hook check and (b) a partial unique index in the migration:

```sql
CREATE UNIQUE INDEX IF NOT EXISTS reviews_customer_property_idx
  ON reviews (customer_id, property_id) WHERE property_id IS NOT NULL;
-- repeat for agent_id and project_id
```

---

## 6. Moderation Workflow (D2)

```
                    customer submits
                          │
                          ▼
                    ┌───────────┐
                    │  pending  │◄──────────┐
                    └─────┬─────┘           │
         ┌────────────────┼─────────────┐  │ customer edits
         │                │             │  │ (while pending)
         ▼                ▼             ▼  │
   ┌──────────┐    ┌───────────┐   ┌──────────┘
   │ approved │    │ rejected  │   │
   └────┬─────┘    └───────────┘   │
        │                          │
        ▼                          │
   ┌──────────┐  admin flags ──────┘
   │ flagged  │──► approved | rejected
   └──────────┘
```

- `status` is **write-restricted to admin/super_admin** (`fieldAdminOnly`). A customer cannot self-publish by PATCHing the field.
- Approve / reject / flag write `moderatedBy` + `moderatedAt` via an `afterChange` hook and emit an audit entry.
- Only `approved` reviews are readable by the public API and only they feed the aggregate.
- Aggregate is recalculated on **every** status transition (a rejection must decrement, not just an approval increment).
- Customer may edit or delete their own review **only while `pending`**; after moderation it becomes read-only to them (they can request removal via support).

---

## 7. Access Control Matrix

| Operation | Anonymous | Customer | Agent | Admin / Super admin |
|---|---|---|---|---|
| Read approved reviews | ✅ | ✅ | ✅ | ✅ |
| Read pending/rejected | ❌ | own only | ❌ | ✅ |
| Create | ❌ | ✅ if eligible | ❌ | ✅ (override) |
| Update | ❌ | own, `pending` only | ❌ | ✅ |
| Update `status` | ❌ | ❌ | ❌ | ✅ |
| Delete | ❌ | own, `pending` only | ❌ | super_admin |

Implementation: read access returns a `where` fragment (`{ status: { equals: 'approved' } }`) for anonymous, an `or` of `status: approved` / `customer: me` for customers, `true` for admins. Create uses `isAuthenticated` at the collection level with the eligibility check in the hook (hooks run for Local API too, so the REST and admin paths are both covered).

Admin-panel visibility: `payload.config.ts` `buildConfigWithRbacTweaks` hides any collection not in `agentVisibleSlugs` from agents. `reviews` is **not** added to that set in Phase A/B — agents see their ratings on the public profile, not in the admin panel. If the Phase C "agent response" feature ships, `reviews` gets added then.

---

## 8. API Surface

New routes under `src/app/(frontend)/[locale]/api/`, following the existing `favorites` / `saved-searches` pattern:

| Method | Path | Auth | Behaviour |
|---|---|---|---|
| `GET` | `/api/reviews?targetType=&targetId=&page=` | public | Approved only, paginated, newest first, with aggregate header |
| `POST` | `/api/reviews` | customer | Validates eligibility + uniqueness → `201 pending` |
| `PATCH` | `/api/reviews/[id]` | owner | Only while `pending` |
| `DELETE` | `/api/reviews/[id]` | owner | Only while `pending` |
| `POST` | `/api/reviews/[id]/helpful` | customer | Phase C |

Moderation happens through the Payload admin UI and the standard `/api/reviews/:id` admin-authenticated endpoint; no bespoke admin route is needed.

Validation uses `zod` (already a dependency, see `src/lib/schemas.ts`) so the route handler and the Payload hook share one schema — note `tests/int/schemas.int.spec.ts` already unit-tests shared schemas, so this fits an existing convention.

---

## 9. Frontend

New components in `src/components/`:

| Component | Role |
|---|---|
| `RatingStars.tsx` | Read-only + interactive star widget; RTL-aware (`dir=rtl` reverses fill direction) |
| `RatingSummary.tsx` | Average, total count, and 5→1 distribution bars |
| `ReviewList.tsx` / `ReviewCard.tsx` | Paginated list, verified badge, criteria breakdown, staff response |
| `ReviewForm.tsx` | Criteria inputs per target type; renders an "unable to review" state when ineligible |

Placement:
- **Property detail** — new tab in `PropertyActionTabs.tsx`; summary in the header near the price.
- **Project detail** — new section on `projects/[slug]/page.tsx`.
- **Agents listing / profile** — `agents/page.tsx` (requires the D5 profile join).

Design system: Deep Teal `#0f5132` primary, Desert Gold `#c6a664` for star fill, `md` (8px) radius on cards, `pill` for the "Verified" badge. No gradients.

SEO: emit `AggregateRating` JSON-LD on property and project detail pages (the `@payloadcms/plugin-seo` is already wired for those collections) — but **only** when `ratingCount >= 1`, to avoid invalid structured data.

---

## 10. i18n

Add a `collections.reviews.*` key block to **both** `src/i18n/collections.en.json` and `collections.ar.json` — labels, group, every field, and the `status` / `targetType` option labels. The unflattener in `src/i18n/index.ts` picks these up automatically; `payloadI18n` merges them into admin translations. Missing Arabic keys silently fall back to English, so this is easy to get subtly wrong — add both sides together.

Also add UI strings for the form/list/empty states to `messages.en.json` / `messages.ar.json`.

---

## 11. Migration & Codegen

1. `src/migrations/YYYYMMDD_HHMMSS.ts` — `CREATE TABLE IF NOT EXISTS "reviews" (...)`, indexes on `customer_id`, `target_type`, `status`, `overall`, the three FKs, and the three partial unique indexes. Include an idempotent `down()`.
2. A second migration adds the `ratingSummary` columns to `properties`, `projects`, `agents` (or fold into step 1).
3. Register `Reviews` in `src/payload.config.ts` collections array (and import).
4. `npm run generate:types` → regenerates `src/payload-types.ts`.
5. `npm run generate:importmap` if any custom admin components are added.

Dev note: `db.push` is enabled only when `PAYLOAD_DB_PUSH === 'true'`, so in dev you can skip the migration; production needs it committed.

---

## 12. Phased Implementation

### Phase A — Core (schema, eligibility, moderation)

| Step | Files |
|---|---|
| A1 | `src/collections/Reviews.ts` (new) |
| A2 | `src/hooks/review.hooks.ts` (new) — target validation, customer auto-set, eligibility, unique check, moderation metadata |
| A3 | `src/lib/reviewEligibility.ts` (new) — shared eligibility query used by hook + API + UI |
| A4 | `src/lib/reviewAggregate.ts` (new) — recompute + write aggregates for a target |
| A5 | `src/collections/Properties.ts`, `Projects.ts`, `Agents.ts` — add `ratingSummary` groups (readOnly) |
| A6 | `src/payload.config.ts` — register collection |
| A7 | `src/i18n/collections.en.json`, `collections.ar.json` — label block |
| A8 | Migration(s) |
| A9 | `generate:types` |

Exit test: an admin can create/moderate a review in the Payload admin; aggregates update on approval; an ineligible customer is rejected.

### Phase B — Public read + write

| Step | Files |
|---|---|
| B1 | `src/components/RatingStars.tsx`, `RatingSummary.tsx` |
| B2 | `src/components/ReviewList.tsx`, `ReviewCard.tsx`, `ReviewForm.tsx` |
| B3 | `api/reviews/route.ts`, `api/reviews/[id]/route.ts` |
| B4 | Wire into property detail (`PropertyActionTabs.tsx`), project detail, agents listing |
| B5 | `AggregateRating` JSON-LD on property/project pages |

Exit test: end-to-end — completed viewing → review submitted as pending → admin approves → stars appear on the property page and the aggregate matches.

### Phase C — Admin queue & engagement

| Step | Files |
|---|---|
| C1 | `dashboard/admin/reviews/page.tsx` — moderation queue (filter by status, bulk approve/reject) |
| C2 | Notification template "Rate your experience" triggered on `viewing-requests.status → completed` |
| C3 | `helpfulCount` voting |
| C4 | Agent/staff public `response` to a review + `reviews` added to `agentVisibleSlugs` |
| C5 | `review_approved` / `review_rejected` audit actions in `src/lib/audit.ts` |

---

## 13. Testing

- **Unit / integration** (`tests/int/reviews.int.spec.ts`): eligibility matrix (each row of §5, plus the negative cases), one-review-per-target enforcement, aggregate recompute on approve/reject/delete, `status` field not writable by customer, public read excludes non-approved.
- **E2E** (`tests/e2e/reviews.e2e.spec.ts`): customer journey from completed viewing to visible review; admin moderation in the panel; Arabic RTL rendering of `RatingStars`.
- Follow the existing RBAC test conventions in `tests/int/properties-rbac.int.spec.ts`.

---

## 14. Risks & Open Questions

1. **Cold start.** A brand-new module with zero reviews looks worse than no module. Recommend either seeding a small set of approved reviews or hiding the summary block below a threshold (e.g. `ratingCount >= 3`).
2. **D5 is not yet settled** (§4.3). Confirm `agents` vs `users` as the agent target before Phase A.
3. **Eligibility is strict by design** — a customer who toured a property via a phone call with no `viewing-requests` record cannot review it. Consider an admin "grant review permission" override (a `manualGrant` checkbox + `sourceEnquiry: null`) if that blocks real usage.
4. **Negative-review policy.** Rejecting a bad review is a legal/trust risk. Recommend publishing a clear policy in `SiteSettings` and using `rejected` only for policy violations (profanity, personal data), not for low scores. `flagged` exists for the grey zone.
5. **Gaming.** Even with verified-only, an agent could coach customers. `helpfulCount` and the moderation queue are the mitigations; a per-IP rate limit on review creation is a cheap addition.
6. **Localization of UGC.** Reviews are stored unlocalized. The UI around them is translated; review text is not. Confirm this is acceptable for the Arabic audience.
7. **Aggregate drift.** If a review is deleted directly in SQL or the hook throws, aggregates go stale. Add a small admin "recalculate all ratings" action as a safety valve.

---

## 15. File Change Summary

| Action | Path |
|---|---|
| new | `src/collections/Reviews.ts` |
| new | `src/hooks/review.hooks.ts` |
| new | `src/lib/reviewEligibility.ts` |
| new | `src/lib/reviewAggregate.ts` |
| new | `src/components/RatingStars.tsx`, `RatingSummary.tsx`, `ReviewList.tsx`, `ReviewCard.tsx`, `ReviewForm.tsx` |
| new | `src/app/api/reviews/route.ts`, `src/app/api/reviews/[id]/route.ts`, `src/app/api/reviews/eligible/route.ts` (non-locale — see note) |
| new | `src/app/(dashboard)/[locale]/dashboard/admin/reviews/page.tsx` (Phase C) |
| new | `src/migrations/YYYYMMDD_HHMMSS.ts` |
| new | `tests/int/reviews.int.spec.ts`, `tests/e2e/reviews.e2e.spec.ts` |
| edit | `src/collections/Properties.ts`, `Projects.ts`, `Agents.ts` |
| edit | `src/payload.config.ts` |
| edit | `src/i18n/collections.en.json`, `collections.ar.json`, `messages.en.json`, `messages.ar.json` |
| edit | `src/lib/audit.ts` (Phase C), `src/lib/schemas.ts` |
| edit | `src/components/PropertyActionTabs.tsx`, `src/app/(frontend)/[locale]/projects/[slug]/page.tsx`, `src/app/(frontend)/[locale]/agents/page.tsx` |
