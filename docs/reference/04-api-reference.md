# API reference

Hand-written endpoints live under `src/app/api/`. Payload's generated REST and GraphQL live under
`src/app/(payload)/api/` and are documented by Payload itself.

Auth column legend:

- **Public** — no authentication required.
- **Auth** — any authenticated, active user (`authenticate()`, which includes the MFA gate).
- **Staff** — admin or super-admin.
- **Agent+** — agent, admin or super-admin.
- **Owner** — the record's owner (or staff).

## 1. Accounts and session

| Endpoint | Method | Auth | Request → Response |
|---|---|---|---|
| `/api/register` | POST | Public | `{name, email, password, phone?, consent{privacyAccepted, marketingOptIn, …}}` → `{id, email}`. `400` without privacy consent, `409` on duplicate. Records consent and sends a verification email |
| `/api/agent-applications/register` | POST | Public | Become-an-agent registration; creates an `agent` / `pending` user plus the application → `{id, email}`. `409` on duplicate |
| `/api/agent-applications` | POST | Public (auth optional) | `{fullName, email, phone, licenseNumber, agency?, experienceYears?, location?, bio?, agreeToTerms}` → `{id}`. Notifies admins |
| `/api/auth/verify-email` | POST | Public | `{token}` (body or query) → `{verified: true}`; `400` on an invalid or expired token |
| `/api/auth/resend-verification` | POST | Auth | `{}` → `{sent: true}` |
| `/api/logout` | POST | First factor | Same-origin check; clears `payload-token` and MFA cookies; `303` to `/login` |
| `/api/profile` | PATCH | Auth | `{name?, phone?, preferredLanguage?, avatar?, password?, buyRentPreference?, budgetMin?, budgetMax?, preferredLocations?}` → the updated profile including `avatarUrl`. Preferences are customer-only |
| `/api/consent` | POST | Public | `{email?, purposes{purpose: boolean}, source}` → `{ok: true}` (`201`). For forms that record consent without persisting anything else |
| `/api/health` | GET | Public | `SELECT 1` → `200 {ok: true}`, or `503` |

## 2. Listings

| Endpoint | Method | Auth | Request → Response |
|---|---|---|---|
| `/api/properties/submit` | POST | Agent+ | `{id}` → `{id, status: 'pending_review'}`. Agents may only submit their own drafts or rejections. Notifies admins |
| `/api/properties/review` | POST | Staff | `{id, action: 'approve' \| 'publish' \| 'reject', reason?}` → `{id, status}`. Transition-checked |

## 3. Enquiries, viewings and CRM

| Endpoint | Method | Auth | Request → Response |
|---|---|---|---|
| `/api/enquiries` | POST | Public / Auth | `{property?, project?, message, preferredContactMethod, name?, email?, phone?, enquiryType?, unitInterest?, consent}` → `{id}` (`201`). Consent required; auto-assigns the property's agent |
| `/api/enquiries/[id]` | POST | Agent+ | `{internalNotes}` → `{id, internalNotes}`. Appends an internal note to a lead the agent owns. **Deliberately does not accept `status`** |
| `/api/viewings` | POST | Auth | `{property, date, time, customerNotes?}` → `{id, status: 'requested'}`. Requires a future date and allows one active viewing per property per day; links the lead |
| `/api/viewings/[id]` | POST | Auth | `{action: 'confirm' \| 'reschedule' \| 'cancel' \| 'complete' \| 'no_show', date?, time?}` → `{id, status}`. Transition-guarded; notifies the customer, and the agent on a customer cancel/reschedule |
| `/api/agent/leads/[id]` | PATCH | Agent+ | `{status?, assignedAgent?}` → `{id, status, assignedAgent}`. Pipeline transition map (`lost` reachable from any active state); reassignment is admin-only; writes a `lead-activities` row. `422` on an invalid transition |
| `/api/agent/viewings/[id]` | POST | Agent+ | `{action, customerFeedback?, interestLevel?, nextAction?, date?, time?}` → `{id, status}`. Ownership via `assignedAgent` or the property; notifies the customer |
| `/api/agent/activities` | POST | Agent+ | `{lead, type, summary, notes?, outcome?, durationMinutes?, nextAction?}` → `{id}` (`201`). Agent scoped to their own lead |
| `/api/agent/follow-ups` | POST | Agent+ | `{title, priority, dueDate, dueTime?, notes?, lead?, type?}` → `{id}` |
| `/api/agent/follow-ups` | PATCH | Agent+ | `{id, status}` → `{id, status}` |
| `/api/agent/availability` | POST | Agent+ | `{kind, dayOfWeek?, startTime?, endTime?, blockStart?, blockEnd?, blockReason?}` → `{id}` |
| `/api/agent/availability` | DELETE | Super-admin | `?id=` → `{ok: true}` |

## 4. Customer convenience

| Endpoint | Method | Auth | Request → Response |
|---|---|---|---|
| `/api/favorites` | GET | Auth | → `{ids: []}` — the caller's favorite property ids |
| `/api/favorites` | POST | Auth | `{property}` → `{id, state}` |
| `/api/favorites` | DELETE | Auth | `?property=` → `{state: 'removed'}` |
| `/api/saved-searches` | GET / POST / PATCH / DELETE | Owner | POST body `{name, purpose, propertyType, location, minPrice, maxPrice, bedrooms, bathrooms, minArea, furnishing, alertsEnabled}`; PATCH and DELETE verify ownership (or admin) |
| `/api/notifications` | GET | Auth | → the caller's latest 50 notifications |
| `/api/notifications` | POST | Auth | `{id}` or `{markAll: true}` → `{ok, count?}` |

## 5. Reviews

| Endpoint | Method | Auth | Request → Response |
|---|---|---|---|
| `/api/reviews` | GET | Public | `?targetType&targetId&page` → `{docs, page, totalPages, totalDocs}` — approved reviews only |
| `/api/reviews` | POST | Auth | `{targetType, targetId, overall, title?, comment, criteria}` → `{id, status}`. Eligibility enforced; customers always land in `pending` |
| `/api/reviews/eligible` | GET | Public (user optional) | `?targetType&targetId` → `{eligible, reason, alreadyReviewed?}` |
| `/api/reviews/[id]` | PATCH | Owner | `{overall?, title?, comment?, criteria?, targetType?}` → `{id, status}`. Own pending review only |
| `/api/reviews/[id]` | DELETE | Owner | → `{state: 'removed'}` |
| `/api/reviews/[id]/helpful` | POST | Auth | `{}` → `{helpfulCount, voted: true}`. Customers only, approved reviews only, one vote per user; `409` if already voted |
| `/api/reviews/[id]/respond` | POST | Agent+ | `{body}` → `{success: true}`. Agents may respond only to reviews about themselves; ≤1000 characters |

## 6. Privacy (PDPL)

| Endpoint | Method | Auth | Request → Response |
|---|---|---|---|
| `/api/privacy/export` | GET | Auth | → a JSON attachment bundling the caller's own records (enquiries, viewings, saved searches, favorites, notifications, reviews, consent logs, DSRs, agent profile). Logs a completed `portability` request |
| `/api/privacy/delete` | POST | Auth (customers only) | → `{ok, reference, deletionRequestedAt, graceDays: 30}`. Disables the account, clears sessions, logs an in-progress `deletion` request, clears cookies. `403` for staff |

## 7. AI

| Endpoint | Method | Auth | Request → Response |
|---|---|---|---|
| `/api/ai/assistant` | POST | Auth | `{messages[]}` or `{question, propertyContext?}` → a text stream. Per-user daily quota; Qdrant semantic or raw-listing context; message and body size caps. `429` when the quota is exhausted, `503` when AI is unconfigured |
| `/api/ai/status` | GET | Super-admin | → provider, model and source. Never the key |
| `/api/ai/test-connection` | POST | Super-admin | → `{ok, provider, model, source, message}` — a live provider round-trip |
| `/api/ai/models` | GET | Staff | `?provider=&refresh=true` → `{provider, models, refreshed, reason}`, or `{providers}`. Live discovery; no static catalogue |

## 8. Operations and delivery

| Endpoint | Method | Auth | Purpose |
|---|---|---|---|
| `/api/admin/qdrant-sync` | GET / POST | Staff | Bulk-index published properties into Qdrant → `{success, indexed, skipped, errors}`. `503` when Qdrant is not configured |
| `/api/pwa-icon` | GET | Public | A square PWA icon (180/192/512) resized from the Site Settings upload, with a static fallback |
| `/media/[...path]` | GET | Access-respecting | Legacy media URL → `307` redirect to `/api/media/file/<name>` after a media access lookup; `404` when denied |
| `/sitemap.xml` | GET | Public | Sitemap index |
| `/sitemap/[id]` | GET | Public | One child sitemap (`<locale>-<group>-<page>`) |

## 9. Payload's own API

Payload generates REST and GraphQL from the collection config, mounted at:

- `src/app/(payload)/api/[...slug]/route.ts` — REST
- `src/app/(payload)/api/graphql/route.ts` — GraphQL
- `src/app/(payload)/api/graphql-playground/route.ts` — playground

Because these are generated from the config, **the access functions in `src/access/index.ts` are the
security boundary for this surface**. A field that is readable at the field level will be readable
through the REST API. See [05-security-and-rbac.md](05-security-and-rbac.md).

## Conventions

- Responses are JSON unless stated otherwise; errors follow the project's standard error shape with a
  localized message.
- Validation is server-side and authoritative. Client-side Zod schemas in `src/lib/schemas.ts` are a
  UX layer, not a security layer.
- Rate limiting applies at the proxy for IP-scoped limits, plus the per-user AI quota.
- Never trust a client-supplied `role`, `status`, `assignedAgent` or `customer` — those are
  re-derived server-side from `req.user`.

## See also

- [03-features.md](03-features.md) — the features these endpoints serve
- [05-security-and-rbac.md](05-security-and-rbac.md) — the access model
- [08-operations.md](08-operations.md) — verification scripts that exercise these routes
