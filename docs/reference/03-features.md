# Feature catalogue

What the product does, grouped by who uses it. Each entry names the routes and source files that
implement it.

## 1. Public site

Route group `(frontend)`, all under `/[locale]`.

| Page | Route | What it does |
|---|---|---|
| Home | `/` | Hero with search bar, browse-by-location, featured listings, "why us", latest listings, testimonials, location CTA. Reads `cachedLatestProperties`, `cachedHomeLocations`, `cachedPublishedCount`, `cachedSearchFilterData` and the brand settings |
| Property search | `/properties`, `/properties/search` | Both render `PropertySearchResults` with `purpose=sale` as the default. `/properties/search` is the target used by saved searches and the map entry point |
| Property detail | `/properties/[slug]` | Anonymous visitors get a cached public DTO; signed-in users get a per-request overlay resolving the legal documents their role may read (`resolveForUser`). `generateMetadata` via `extractEntitySeo` |
| Projects | `/projects`, `/projects/[slug]` | Paginated project grid; project detail with milestones, floor plans, amenities and map |
| Developers | `/developers`, `/developers/[slug]` | Developer cards with active-project counts; profile with that developer's projects |
| Locations | `/locations`, `/locations/[slug]` | Locations grouped by type with listing counts; detail shows the parent breadcrumb chain, child areas and the listings in that location |
| Agents | `/agents` | Paginated public agent directory |
| Become an agent | `/become-an-agent` | Shows an "already an agent" CTA to existing agents, otherwise `BecomeAgentForm` |
| Favorites | `/favorites` | Auth-gated (redirects to `/login`); paginated favorites mapped through `PublicPropertyDTO` |
| About / Terms | `/about`, `/terms` | Static content from the i18n catalogue |
| Privacy | `/privacy` | PDPL notice — controller identity, DPO contact, purposes and legal basis, retention, rights, MTCIT complaint route — sourced from Site Settings → Legal |
| Contact | `/contact` | Contact details from Site Settings; the form records consent via `POST /api/consent` |

Site-wide chrome: `Header` with `LocaleSwitcher` and theme toggle, `Footer`, `GlobalChatWidget` (only
when AI is configured), cookie-consent provider, maintenance gate, currency provider, toast provider.

## 2. Accounts and authentication

| Feature | Route / file | Notes |
|---|---|---|
| Registration | `/register` → `POST /api/register` | Consent to the privacy policy is mandatory; duplicate email returns 409. Records consent and sends a verification email |
| Login | `/login` → Payload's `/api/users/login` | On success `hardNavigate()` to `?redirect=` or `/dashboard` |
| Forgot / reset password | `/forgot-password`, `/reset-password` | Custom per-locale HTML email |
| Email verification | `/verify-email` → `POST /api/auth/verify-email` | 24-hour token TTL (`src/lib/verification.ts`); resend via `POST /api/auth/resend-verification` |
| Logout | `POST /api/logout` | Same-origin check; clears `payload-token` and the MFA cookies; 303 to `/login` |
| Profile | `/dashboard/*/profile` → `PATCH /api/profile` | Name, phone, preferred language, avatar, password. Budget and location preferences are customer-only |
| MFA (TOTP) | `/dashboard/mfa`, `/dashboard/mfa/verify` | See §3 |

### MFA

Administrators and super-admins must enrol a TOTP second factor.

- `POST /dashboard/admin/mfa/enable` generates a base32 secret and stores it in an encrypted,
  10-minute `mfa_enrollment` cookie.
- `/dashboard/mfa/verify` verifies the code against the enrolment secret (or the committed one) and
  sets an HMAC-signed `mfa_verified` cookie valid for 8 hours, bound to the user, session and factor.
- `POST /dashboard/admin/mfa/reset` clears `mfaSecret`, sets `mfaEnabled = false`, keeps only the
  current session and deletes the MFA cookies.

`src/lib/totp.ts` is a dependency-free RFC 6238 implementation over Web Crypto with a ±1 step window.
`authenticateFirstFactor()` lets an MFA-enabled admin reach the unlock page;
`authenticate()` enforces the second factor everywhere else.

## 3. Property discovery and search

Full mechanics are in [07-search-and-ai.md](07-search-and-ai.md). Feature summary:

- Filters: purpose, property type, location, project, developer, agent, price range, bedrooms,
  bathrooms, minimum area, furnishing, amenities, and map radius.
- Sort: `price-asc`, `price-desc`, `area-asc`, `area-desc`, `newest`, `relevance`, and
  distance-based ordering in the geo path.
- URL search parameters are the source of truth for filters — a search is shareable and
  back-button-correct.
- Filter options (purpose, bedroom counts, furnishing) are computed from the live published
  inventory rather than hard-coded.
- Map with a choice of OpenStreetMap, Google Maps or MapLibre, centred from Site Settings.
- Favorites, saved searches, and email/in-app alerts when a matching property is published.

## 4. Property lifecycle and publication

```
draft → pending_review → approved → published → reserved / sold / rented / leased
                                        ↓
                            withdrawn / expired / rejected / archived
```

- Agents create and edit their own listings only. `POST /api/properties/submit` moves a draft or
  rejected listing to `pending_review` and notifies admins.
- `POST /api/properties/review` lets an admin `approve`, `publish` or `reject` (with a reason).
  Transitions are validated against the allowed-transition map; a super-admin can bypass.
- Incomplete inventory cannot be published — required fields and at least one primary image are
  enforced before a listing leaves review.
- Publication stamps `publishedAt`, syncs the listing to Qdrant, dispatches saved-search alerts,
  revalidates caches, and writes an audit entry.
- Admin-only fields (status, publication status, verification status, slug, commission, internal
  notes, owner, legal references) are not writable by agents.
- Agents are warned when their licence or a developer licence is expired or expiring within 30 days
  (`src/lib/licence.ts`).

## 5. Agent onboarding

Two paths, both public:

1. `POST /api/agent-applications/register` — combined registration: creates a user with
   `role: agent`, `status: pending` plus the application record, in one step.
2. `POST /api/agent-applications` — the legacy application form (email only, no account).

On approval an admin promotes the existing user or creates one (`role: agent`, `status: active`),
creates the matching `agents` profile, and sends a per-locale in-app notification. Rejection never
creates or changes an account. Bulk editing applications is disabled.

## 6. Agent workspace

`/dashboard/agent` (admins also see this as an overview plus the approval queue).

| Page | Purpose |
|---|---|
| Overview | Queue stats (new/open leads, today's follow-ups, today's and upcoming viewings, overdue follow-ups, assigned properties), status-breakdown charts, and — for admins — the pending/approved/rejected property queue with inline `ReviewProperty` actions |
| Leads | Paginated lead table with status and priority filters; admins additionally get assigned/unassigned; CSV and PDF export |
| Lead detail | Pipeline status selector, admin-only agent reassignment, customer details, property, requirements, internal notes, activity timeline, follow-ups and viewings |
| My Properties | The agent's listings with status/purpose filters, export, and a submit-for-review action for drafts and rejections |
| My Clients | Derived from the agent's leads: distinct customers and guests with lead/property counts, a "looking for" preference summary and the latest message |
| Follow-ups | Buckets for overdue / today / upcoming / done, each independently paginated; create form scoped to the agent's own leads |
| Calendar | Viewings grouped by date with a Today / History toggle |
| Availability | Recurring working hours and blocked periods (`AvailabilityForm`) |
| Performance | Nine metric cards: leads, contacted, qualified, viewings, completed viewings, conversions, lost, overdue follow-ups, activities |
| Notifications | Paginated feed with mark-all-read |
| Profile | `ProfileForm` |

## 7. Customer workspace

`/dashboard/customer`.

| Page | Purpose |
|---|---|
| Overview | Saved/enquiry/viewing counts, preference-based property matches (`buildPreferenceConditions`), favorites, recent enquiries and viewings, the `DataRightsCard` (export / delete), logout |
| Enquiries | Paginated own enquiries; detail is a read-only thread with the assigned agent card and **no** internal notes |
| Viewings | Paginated own viewings; detail offers cancel and reschedule via `ViewingActions` |
| Saved searches | Criteria, alert status, "view results" link, delete |
| Notifications | Paginated feed with mark-all-read |
| Profile | `ProfileForm` plus `PropertyPreferencesForm` (budget, buy/rent, preferred locations) |

Preference matching expands a matched location down its parent tree (max depth 6) and falls back to
free-text address matching, so "looking in Muscat" also surfaces listings filed under a wilayat.

## 8. Admin workspace

`/dashboard/admin`.

| Page | Purpose |
|---|---|
| Control centre | Totals, a quick-action matrix (reports, Site Settings, feature flags, templates, reviews, MFA, audit logs), a 6-month signup trend, status breakdowns, a paginated user table with an inline status toggle, a security-events feed, and the recent audit log with export. The status toggle protects the last active super-admin |
| Reviews | Moderation queue with status tabs and counts; server actions `moderateReview` and `bulkModerate` |
| Reports | Aggregate counts by status for properties, leads, viewings and users, with stat grids, charts and CSV/PDF export |
| Notification templates | Template previews with token substitution; warns when an app notification key has no template |
| Notifications | The admin's own feed |

Beyond the dashboards, `/admin` is the Payload CMS panel: all 32 collections and both globals, with
bilingual labels. Collection and global visibility is gated so agents only see the ten collections
they need; everything else is admin/super-admin only.

## 9. Reviews and ratings

Full detail in [07-search-and-ai.md](07-search-and-ai.md) §Reviews. Feature summary:

- Targets: property, agent or project — exactly one per review.
- Eligibility is enforced: a customer must have a real interaction (a completed viewing, or an
  enquiry in an engaged status) with the target, and may review it once.
- Per-target criteria (property: value/location/condition/accuracy; agent:
  responsiveness/knowledge/professionalism; project: value/amenities/constructionQuality/location).
- Customer submissions always start `pending` — nobody self-publishes. Admins moderate to
  `approved` / `rejected` / `flagged`.
- Only approved reviews count toward the denormalized `ratingSummary` on properties, projects and
  users, which is recomputed on every write and delete.
- Helpful votes: customers only, approved reviews only, one vote per user.
- Agents may post one response to reviews about themselves (≤1000 characters).
- `AggregateRating` JSON-LD is emitted on review-bearing pages.

## 10. Notifications

In-app, email, WhatsApp and SMS, dispatched by `notifyUser` (`src/lib/notify.ts`).

| Trigger | Recipient |
|---|---|
| New enquiry | Assigned agent, or all active admins when unassigned |
| Duplicate enquiry | Assigned agent |
| New viewing request | Assigned agent |
| Viewing status change | Customer |
| Viewing completed | Customer (review prompt) |
| Customer cancels or reschedules | Agent |
| Property published matching a saved search | Each matching customer |
| Agent application approved or rejected | Applicant (in-app only) |

Copy is editable in the admin panel (`notification-templates`). Templates are localized and resolved
**per locale** — never resolved once and copied. Delivery is gated by the template's `channel` and
`enabled` fields; a disabled template suppresses the notification entirely. There is no digest or
batching job: every event sends immediately.

## 11. AI assistant

`POST /api/ai/assistant` answers listing questions grounded only in published properties, streaming
the reply. It is surfaced as the `ListingAssistant` widget on property pages and the
`GlobalChatWidget` site-wide.

- Requires login (any active user) and enforces a per-user daily quota
  (`AI_DAILY_QUOTA`, default 50 for customers and 500 for staff).
- Uses Qdrant semantic retrieval when configured, otherwise falls back to raw listing context.
- Can call booking tools (`createEnquiry`, `bookViewing`) scoped to the authenticated user, with
  consent enforced and one active viewing per property per day.
- The model, provider and key are configured centrally in Site Settings → AI. Live model discovery
  is exposed at `GET /api/ai/models`; there is no static model catalogue.
- The key is encrypted at rest with AES-256-GCM and returned masked. A status endpoint
  (`GET /api/ai/status`) and a live round-trip test (`POST /api/ai/test-connection`) are
  super-admin only.

## 12. Privacy and compliance (Oman PDPL)

- **Consent** is recorded as immutable rows (`consent-logs`) via `recordConsent`, for purposes
  essential / marketing / data_sharing / ai_processing / analytics, each stamped with the policy
  version, source, IP and user-agent. Withdrawal is a new row, never an edit. Consent is mandatory
  at registration and on enquiry submission.
- **Data export** — `GET /api/privacy/export` returns the subject's own records as allow-listed JSON
  and logs a completed `portability` request.
- **Erasure** — `POST /api/privacy/delete` is customers only (staff are refused). It disables the
  account immediately, clears sessions, stamps `deletionRequestedAt`, logs an in-progress `deletion`
  request and clears cookies. The permanent erase runs after a 30-day grace period — but see
  [09-known-gaps.md](09-known-gaps.md): that job is not implemented.
- **Breach register** — `breach-logs` derives `dueAt = detectedAt + 72h` (the MTCIT notification
  window) and tracks severity, containment and regulator/subject notifications.
- **DSR register** — `data-subject-requests` derives `dueAt = createdAt + 45 days`.
- **Legal disclosure** — `/privacy` renders controller identity, DPO contact, purposes and legal
  basis, retention periods, rights, cross-border transfers and the MTCIT complaint route.

## 13. SEO, PWA and theming

- Per-entity SEO via `@payloadcms/plugin-seo` on properties, projects, developers and locations, plus
  per-page SEO from Site Settings → Page SEO (13 fixed page keys).
- Canonical URLs and `hreflang` with `x-default` generated by `buildPageMetadata`.
- Sitemap index at `/sitemap.xml` with per-locale child sitemaps (200 URLs per chunk).
- JSON-LD: `Organization`/`RealEstateAgent` and `WebSite` site-wide, `AggregateRating` on reviews.
- PWA icon at `/api/pwa-icon` (180/192/512) auto-resized from the Site Settings upload, with a
  static fallback.
- Theme tokens are admin-editable daisyUI variables, validated for contrast-safe use, and emitted as
  CSS custom properties for light and dark. The public site has a theme toggle and an
  init script that applies the stored preference before paint.

## See also

- [04-api-reference.md](04-api-reference.md) — the endpoints behind these features
- [05-security-and-rbac.md](05-security-and-rbac.md) — who can do what
- [07-search-and-ai.md](07-search-and-ai.md) — search, matching, reviews and AI in depth
- [09-known-gaps.md](09-known-gaps.md) — what is missing
