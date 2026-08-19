# Customer Portal — Implementation Plan

**Source spec:** `docs/customer-modules-and-functionalities.md` (38 sections, 22 modules)
**Repo baseline:** Next.js 16 App Router + Payload CMS v3 + PostgreSQL/PostGIS + Redis
**Customer route convention:** `/dashboard/customer/*` (repo-built; spec's `/account/*` treated as conceptual)
**Customer API convention:** `/api/*` (already matches spec's `/customer/*` intent)

---

## 0. Grounding / Decisions (resolve before Phase 1)

- [ ] **Confirm route convention** — keep `/dashboard/customer/*` (recommended) vs migrate to `/account/*`.
- [ ] **i18n strategy** — adopt `next-intl` (recommended) to back Arabic/RTL properly; `src/i18n/payload/ar.ts` exists but no runtime lib is installed.
- [ ] **Notification channels** — confirm providers for WhatsApp/SMS (Twilio/MessageBird) and email (SES/SMTP) before Phase 7.
- [ ] **Map provider** — pick Mapbox / MapLibre / Leaflet + clustering lib before Phase 4.
- [ ] **Customer Activity storage** — add `customer-activity` collection (no-op now, powers analytics/recommendations later).

## 1. Authentication hardending (spec §2)
- [ ] Email verification flow (token + verify route + resend).
- [ ] Forgot / reset password route + UI.
- [ ] Change-password UI (profile) using Payload auth.
- [ ] Session management (list/revoke) + account suspension handling.
- [ ] Optional MFA (admin dashboard already has MFA scaffolding — reuse).
- [ ] Verify login uses Payload `/api/users/login`; keep spec's "do not expose raw docs" for everything except auth.

## 2. Profile & Privacy (spec §3, §21)
- [ ] Extend `Users` collection: `buyRentPreference`, `preferredLocations[]`, `budgetMin/Max`, `propertyPreferences`.
- [ ] Profile page: edit all fields, upload photo, verify email/phone.
- [ ] Delete-account flow (soft-disable + data retention policy).
- [ ] Notification preferences fields on user (bridge to Phase 9).

## 3. Dashboard enrichment (spec §3)
- [ ] Priority ordering: Upcoming Viewing → Recent Enquiry → Saved → Notifications.
- [ ] Unread notification count badge.
- [ ] Recently-viewed widget (Phase 6 data).
- [ ] Recommended properties widget (Phase 2 / rule-based stub).

## 4. Property Search parity + Map Search (spec §5, §6)
- [ ] Audit `/properties` filters against spec §5 list (sale/rent, type, location, project, price, beds, baths, area, plot, furnishing, condition, amenities, features, featured).
- [ ] URL-param search state (`/properties?purpose=sale&...`) — confirm already implemented.
- [ ] **Map Search:** add map lib + viewport-based server queries (PostGIS `ST_DWithin`), marker clustering, list/map toggle, lightweight marker DTO (`id,lat,lng,price,type,slug,thumbnail`).
- [ ] Always ship a list alternative to the map (accessibility/§6).

## 5. Property Details & Sharing (spec §7, §17, §21)
- [ ] Gallery, floor plans, similar-properties, agent/contact block.
- [ ] Actions: Favorite, Enquire, Schedule Viewing, **Share** (WhatsApp/Facebook/X/Email/CopyLink → canonical URL).
- [ ] Track `property_view` into Customer Activity (Phase 10).
- [ ] Enforce DTO sanitization (no `internalNotes`, `leadScore`, `assignmentHistory`).

## 6. Recently Viewed (spec §9)
- [ ] `recently-viewed` API (DB for logged-in, cookie/localStorage fallback for anonymous).
- [ ] Page `/dashboard/customer/recently-viewed`; cap 20–50.

## 7. Saved Searches + Property Alerts (spec §10, §11)
- [ ] Saved-search CRUD + edit filters + enable/disable alerts (API exists; wire UI).
- [ ] **Alert matching job:** new property → match saved searches → notify (In-App + Email first; WhatsApp/SMS on provider ready).
- [ ] Channel dispatch respects Notification Preferences (Phase 9).

## 8. Enquiries & Viewing Management pages (spec §12, §13, §15, §16)
- [ ] **My Enquiries** page `/dashboard/customer/enquiries` + `/[id]` (reference, property, date, customer-facing status, assigned contact, last update). **Never expose CRM notes / lead score.**
- [ ] **Viewing Management** page `/dashboard/customer/viewings` + `/[id]` (upcoming/past/cancelled; reschedule, cancel, add-to-calendar, contact agent).
- [ ] Client components calling existing `/api/viewings`, `/api/viewings/[id]`, `/api/enquiries/[id]`.
- [ ] Backend must own conflict/concurrency (already does — keep).

## 9. Notification Center + Preferences (spec §18, §19)
- [ ] Center page already exists — add mark-read / mark-all / open-related / delete.
- [ ] **Preferences page** `/dashboard/customer/preferences`: channel × category matrix (Email/WhatsApp/SMS/In-App × Viewing/Enquiry/Property/SavedSearch/Marketing). Transactional always-on.

## 10. Customer Activity + Analytics (spec §24, §32, §33)
- [ ] `customer-activity` collection + server-side event recording on view/search/favorite/enquiry/viewing.
- [ ] Analytics events (no PII to third parties).
- [ ] Conversion funnel instrumentation (impression→view→favorite/enquiry→lead→viewing→conversion).

## 11. Agent Communication (spec §20)
- [ ] Add Call / WhatsApp / Email deep-links on property + enquiry + viewing screens.
- [ ] Defer full in-app chat to Phase 2.

## 12. Arabic / RTL + Oman locale (spec §29, §30)
- [ ] Install i18n lib; route/locale middleware; `dir="rtl"` switching.
- [ ] Arabic UI strings, Arabic property content, Arabic locations.
- [ ] CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline`, `text-align: start`).
- [ ] OMR currency, `+968` phone mask, `Asia/Muscat` timezone in `lib/format`.

## 13. Accessibility (spec §31)
- [ ] WCAG 2.2 AA pass: keyboard nav, visible focus, labels, heading order, contrast, accessible forms/modals, screen-reader support.
- [ ] Run axe/lighthouse in CI.

## 14. Tests (spec §36)
- [ ] Unit/integration (vitest) for each API route: auth, favorites, saved-searches, viewings (conflict), enquiries, notifications.
- [ ] E2E (Playwright): register→search→favorite→enquiry→book viewing→manage.
- [ ] Data-isolation tests: customer A cannot read customer B's enquiries/viewings/favorites.

## Phase 2 (post-MVP, spec §35)
- [ ] Property Comparison (Phase 2).
- [ ] Rule-based Recommendations (start rule-based, no ML).
- [ ] Advanced in-app messaging, personalized feed, advanced preferences, notification automation.

---

## Definition of Done (spec §36) — tracked per module
Auth · Dashboard · Profile · Search · Filters · Map · Details · Favorites · Recently Viewed · Saved Searches · Property Alerts · Enquiries · Viewing Booking · Viewing Mgmt · Notifications · Preferences · Arabic · English · Responsive · Accessibility · API authz · Data isolation · Unit tests · E2E tests.

## Implementation order (spec §37, adapted to repo)
Auth → Profile → Dashboard → Search → Map → Details/Sharing → Favorites → Recently Viewed → Saved Searches/Alerts → Enquiries → Viewing Mgmt → Notifications/Prefs → Agent Comm → Activity/Analytics → Arabic/RTL → Accessibility → Tests.
