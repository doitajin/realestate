# PHASED PLAN — Complete the Customer Module (fix gaps)

## Context
The customer module backend (favorites, saved-searches, notifications, profile, enquiries,
viewings APIs) exists, but the **frontend is incomplete**: `DashboardNav` links customers to
`/dashboard/customer/saved-searches`, `/notifications`, `/profile` — **none of those pages
exist** (only the customer index page does), so they 404. Also:
- `saved-searches/route.ts` has **2 `tsc` errors** (blocks a clean build).
- The `saved-searches` API has no UI at all (dead backend).
- No `profile` editing page/component exists (only `PATCH /api/profile`).
- No customer-facing `notifications` page exists.

## Goal
Make the customer module functional per spec (#25 Customer Account: Profile, Favorites,
Saved Searches, Notifications) and stop the 404s. Keep it server-rendered + minimal client
where interactivity is needed.

## Phase 1 — Fix `saved-searches/route.ts` type errors
- Error 1 (line 42): `draft` missing in `payload.create` options — cast the create/update
  option objects `as any` (contained; collection has no drafts, this is a generated-types
  quirk). Do same for the `PATCH` `payload.update` (line 83) to be safe.
- Error 2 (line 98): `request.nextUrl` is not on `Request` → replace with
  `new URL(request.url).searchParams.get('id')`.
- **Verify:** `npx tsc --noEmit` → 0 errors in this file.

## Phase 2 — Customer sub-pages (server components, fetch via Payload)
Create under `src/app/(dashboard)/dashboard/customer/`:
- `saved-searches/page.tsx` — list the customer's saved searches (GET via payload
  `find` on `saved-searches` where `customer=id`); show name, filters, alerts toggle
  (client `SavedSearchAlertToggle`), delete button (client `SavedSearchDeleteButton`).
  Include a "Save current search" form (client `SaveSearchForm`) that POSTs to
  `/api/saved-searches` with current query params.
- `notifications/page.tsx` — list `notifications` where `user=id`; mark-read affordance
  (client `NotificationItem` that PATCHes readAt, optional — keep simple: list + link).
- `profile/page.tsx` — show name/email/phone/lang; client `ProfileForm` PATCHing
  `/api/profile`.

## Phase 3 — Client components for interactivity
- `src/components/SaveSearchForm.tsx` (`'use client'`): reads current URL query, posts to
  `/api/saved-searches`, then `router.refresh()`.
- `src/components/SavedSearchDeleteButton.tsx` (`'use client'`): DELETE by id + refresh.
- `src/components/ProfileForm.tsx` (`'use client'`): PATCH `/api/profile`.
- (Notifications can be read-only list initially; add mark-read only if quick.)

## Phase 4 — Fix `DashboardNav` (already correct links, pages now exist)
No change needed if the three pages from Phase 2 are created at the exact hrefs
`/dashboard/customer/saved-searches`, `/dashboard/customer/notifications`,
`/dashboard/customer/profile`. Confirm they resolve (no 404).

## Phase 5 — Verify
- `npx tsc --noEmit` → 0 errors repo-wide (this also resolves the 2 pre-existing errors).
- `npm run lint` → 0 new errors in touched files.
- (Optional, DB slow) smoke: login as customer → saved-searches page lists/creates/deletes;
  notifications page lists; profile page edits; nav links no longer 404.

## Notes / out of scope
- No schema/migration change → no `generate:types` needed for the pages (types already exist).
- Alerts delivery (email) is out of scope (no email adapter in repo) — we persist the flag.
- Agent/admin dashboards untouched.
