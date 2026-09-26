# Security and RBAC

## 1. Roles

Four roles, held in `users.role`:

| Role | Intent |
|---|---|
| `customer` | Public user with an account. Owns their enquiries, viewings, favorites, saved searches and reviews |
| `agent` | Internal agent. Owns assigned listings and leads |
| `admin` | Operations staff. Full read/write on operational data; moderates content; cannot delete |
| `super_admin` | Full control, including deletion and role assignment |

Two orthogonal controls modify what a role can reach:

- `users.status` — `pending` / `active` / `suspended` / `disabled`. Only `active` users can log in;
  moving away from `active` clears all sessions.
- `users.dataScope` — `all` or `assigned_only`. `assigned_only` restricts an agent to records where
  they are the assignee.

## 2. The permission helpers

`src/access/index.ts` is the single source of truth. Collection configs compose these helpers.

| Helper | Semantics |
|---|---|
| `permRead(feature)` | Feature-set read gate — see the matrix below |
| `permCreate(feature)` | Feature-set create gate |
| `permUpdate(feature)` | Feature-set update gate |
| `permDelete(feature)` | `super_admin` only, always |
| `isPublic` | Anyone, including anonymous |
| `isAuthenticated` / `isGuest` | Logged in / logged out |
| `readOwnOrAdmin` | Staff see all; everyone else sees only their own row |
| `updateOwnOrAdmin` | Staff can update anyone; a user can update themselves |
| `createByAdmin` / `readAdminOnly` | Staff only |
| `deleteSuperAdminOnly` | Super-admin only |
| `agentOwnedRead(field)` / `agentOwnedWrite(field)` | Agents see/edit **only** records assigned to them — not other agents', not unassigned |
| `crmWrite(ownerField)` | Row-scoped write for CRM records: staff all, agents where assigned *or* owned, customers where owned |
| `ownWrite(ownerField)` | Row-scoped write/delete for the owner only |
| `uploadedByWrite` | Agents may write media they uploaded |
| `mediaRead` | The document-aware media gate — see §5 |
| `getScopeFilter(user, relationField)` | Returns a `where` fragment enforcing `assigned_only` |
| `fieldInternalOnly` / `fieldAdminOnly` | Field-level read gates |
| `fieldWriteAdminOrAgent` / `fieldWriteAdmin` | Field-level write gates |
| `canAssignRole` | Only a super-admin may grant `super_admin`; admin/super-admin may grant any other role. Scripts and seeds (no `req.user`) pass through |

## 3. Role × feature matrix

`super_admin` and `admin` pass every check in `permRead` / `permCreate` / `permUpdate`. The table
below therefore shows only what agents and customers can reach.

| Feature key | Agent read | Agent create | Agent update | Customer read | Customer create | Customer update |
|---|:--:|:--:|:--:|:--:|:--:|:--:|
| `properties` | ✓ | ✓ | ✓ | ✓ | | |
| `projects` | ✓ | ✓ | ✓ | ✓ | | |
| `developers` | ✓ | ✓ | ✓ | ✓ | | |
| `enquiries` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `viewings` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `notifications` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `lead-activities` | ✓ | ✓ | ✓ | | | |
| `follow-ups` | ✓ | ✓ | ✓ | | | |
| `media` | ✓ | ✓ | ✓ | | | |
| `agent-applications` | ✓ | ✓ | ✓ | | | |
| `users` | ✓ | | | ✓ | | |
| `customers` | ✓ | | | | | |
| `locations` | ✓ | ✓ | ✓ | | | |
| `amenities` | ✓ | ✓ | ✓ | | | |
| `features` | ✓ | ✓ | ✓ | | | |
| `property-types` | ✓ | ✓ | ✓ | | | |
| `property-subtypes` | ✓ | ✓ | ✓ | | | |
| `feature-categories` | ✓ | ✓ | ✓ | | | |
| `amenity-categories` | ✓ | ✓ | ✓ | | | |
| `document-types` | ✓ | ✓ | ✓ | | | |
| `utilities` | ✓ | ✓ | ✓ | | | |
| `agents` | ✓ | ✓ | ✓ | | | |
| `favorites` | | | | ✓ | | ✓ |
| `saved-searches` | | | | ✓ | | ✓ |

**Delete is never in this matrix.** `permDelete` returns true only for `super_admin`, regardless of
feature.

> The feature sets are hard-coded in `src/access/index.ts`. The `feature-flags` collection exists but
> no runtime code reads it, so flags currently gate nothing. See
> [09-known-gaps.md](09-known-gaps.md).

## 4. Row-level scoping

A role check answers "may this role touch this collection". Row scoping answers "which rows".

- **Listings.** `agentOwnedRead('assignedAgent')` / `agentOwnedWrite('assignedAgent')` mean an agent
  sees and edits strictly their own properties, projects and developers. Unassigned inventory is
  invisible to agents. Anonymous callers pass through to the caller's published-only filter.
- **Anonymous property reads** are always constrained to `status = published` **and**
  `visibility = public`.
- **CRM records.** `crmWrite` and `ownWrite` return a `where` fragment rather than a boolean, so a
  customer cannot edit another customer's enquiry by guessing an id.
- **Agent availability and follow-ups** use an explicit create-time check
  (`agentScopedCreate`, `enforceAgentLeadScope`) because a `where` fragment cannot apply to a create
  operation — the only thing available at create time is the submitted data.

> **A display filter is not an access boundary.** `filterOptions` on an upload or relationship field
> only narrows what the picker *offers*; it does not restrict what the API accepts. Access must be
> enforced by the field's or collection's `access` function. This exact mistake once leaked
> `customFieldValues` through `GET /api/properties`.

## 5. Document-level access

Legal documents attached to a property carry a per-document `accessLevel`
(`public` / `customer` / `agent` / `manager` / `admin` / `super_admin`).

- `src/lib/documentAccess.ts` defines `ACCESS_RANK` and `canReadDocument`, which **fails closed** on
  an unknown level.
- `mediaRead` scans `propertyDocuments` across all properties, builds a denial set, and returns a
  Payload `where` query that excludes the denied file ids. A file referenced by several properties
  keeps the **strictest** restriction.
- The returned query is always non-empty, so Payload requires a matching Media record before invoking
  the storage handler — a missing record cannot fall through to an unguarded file read.
- Property detail pages resolve documents per request for signed-in users, on top of the cached
  anonymous DTO.

`scripts/verify-detail-render.cjs` asserts that a document above the viewer's rank is not rendered.

## 6. Authentication

- Payload auth with `useSessions: true` and a custom `sessionAuthStrategy`; 7-day token expiry.
- `src/lib/auth.ts` exposes:
  - `authHeaders` — converts the cookie into a JWT for internal calls and blocks cross-site requests.
  - `authenticateFirstFactor` — session valid, status active, but MFA not enforced. Used by the
    dashboard layout so an MFA-enabled admin can reach the unlock page.
  - `authenticate` — first factor **plus** the MFA gate. Used by pages and API routes that touch
    privileged data.
- The session strategy strips credentials on rejection so a failed lookup cannot echo a token.
- `src/lib/routeGuard.ts` provides a second, route-layer check (`getAuthedUser`, `requireRole`,
  `requirePermission`, `guardRole`, `guardPermission`). Defence in depth: a mistake in a collection's
  access function is still caught at the route.

> **Anything that changes who is signed in must call `hardNavigate()`** (`src/lib/sessionNav.ts`),
> never `router.push()` + `router.refresh()`. A soft navigation leaves the stale server-rendered
> shell in place and the user appears to still be the previous identity. Reproduce auth changes in a
> real browser.

## 7. MFA

Admins and super-admins must enrol a TOTP second factor.

- RFC 6238 TOTP implemented dependency-free in `src/lib/totp.ts` over Web Crypto, ±1 step window.
- Enrolment secret is held in an AES-GCM encrypted cookie with a 10-minute life.
- Verification sets an HMAC-signed `mfa_verified` cookie for 8 hours, bound to the user id, the
  session and the factor — so it cannot be replayed across sessions.
- `users.mfaSecret` is hidden and has **no read access** at all.
- Resetting MFA clears the secret, disables MFA, keeps only the current session and deletes the MFA
  cookies.

## 8. Secrets

- The AI provider key is stored in `site-settings.ai.aiApiKey`, encrypted with AES-256-GCM
  (`src/lib/ai/crypto.ts`) and returned masked (`AI_KEY_MASK`) on authenticated reads.
- `AI_KEY_MASK` must be illegal **both** on write and on read: writing the mask back would overwrite
  the real key with a placeholder, and reading it as a real key would send garbage to the provider.
- A secret is only correct if you can name its single decrypt site. If a value is encrypted, exactly
  one function should ever decrypt it; if you cannot point at that function, the secret is not
  actually protected.
- Storage credentials (`storage.secretAccessKey`) are admin-read-only.
- `validateFatalEnv()` in `src/lib/env.ts` throws in production when `DATABASE_URL` is missing or
  `PAYLOAD_SECRET` is shorter than 32 characters, and warns otherwise. It runs at module load so
  `next build` and the Payload CLI are covered too.
- No secret is ever placed in `NEXT_PUBLIC_*` or shipped to the client.

## 9. Transport and headers

`src/proxy.ts` applies CSP and security headers to every response. `CSP_MODE` selects
`off` / `report` / `enforce`; production defaults to report-only so a policy mistake cannot take the
site down. `CSP_REPORT_URI` receives violation reports.

**`frame-src` must include `'self'`.** Floor-plan PDFs are framed from the app's own origin
(`<iframe src={file.url}>` where the media file is `/api/media/file/…` under local-disk storage), so
an allowlist of third-party video hosts alone silently drops every floor plan. `FRAME_SRC` is
`'self' https:` plus the YouTube / Vimeo / Google-Maps embed hosts, and `getEmbedVideoUrl`
(`src/lib/embed.ts`) refuses to return an unrecognised host — otherwise `MediaEmbedList` would frame
something the policy can never match. `tests/unit/cspFrameSrc.test.ts` pins both halves. See
`09-known-gaps.md` §17.1.

## 10. Rate limiting and quotas

- `src/lib/rateLimit.ts` is a fixed-window 60-second limiter. It uses Redis when `REDIS_URL` is set
  (shared across instances) and an in-process `Map` otherwise. It **fails open** — a limiter outage
  must not take the site down.
- The AI assistant has a per-user daily quota tracked in `ai-usage` (`AI_DAILY_QUOTA`, default 50 for
  customers and 500 for staff), enforced per UTC day with a compound unique index on `[user, day]`.

## 11. Audit and consent

- `writeAudit` (`src/lib/audit.ts`) appends to `audit-logs` and **redacts** password, hash, salt and
  token keys before writing. `audit-logs` accepts no direct writes at all — Local API only.
- `recordConsent` (`src/lib/consent.ts`) appends an immutable `consent-logs` row per purpose, stamped
  with the policy version, source, IP and user-agent. Withdrawal is a new row with `granted: false`.
- Sensitive-field redaction must **exempt writers**: never redact a field that the viewer is also
  allowed to write, because the admin editor round-trips exactly what it was handed and would save
  the redacted placeholder back over the real value.

## 12. Public data exposure

- Public responses are built by explicit whitelist serializers in `src/lib/publicDto.ts`
  (`publicFields`, `toPublicMedia`, `toPublicAgent`, `toPublicProperty`, `toPublicReview`,
  `toListingAssistantContext`). The DTO enumerates what may leave; a newly added admin field cannot
  leak by default.
- Never exposed publicly: internal CRM notes, audit data, provider ids, storage credentials, AI keys,
  `mfaSecret`, verification tokens, commission, owner identity, legal document contents above the
  viewer's rank.
- Geo coordinates are rounded and governed by `locationPrecision`; raw coordinates are never
  returned.

## 13. Rules for reviewers

1. **Server-side authorization is authoritative.** Frontend hiding is not security.
2. **Check the field's `access`, not the renderer.** A component that hides a value does not protect
   the API.
3. **Enumerate every shape of a bug before closing the class.** A localization or access bug often
   appears both as an `{en, ar}` object and as a `req.locale === 'ar' ? … : …` ternary. Fixing one
   shape does not fix the class.
4. **Break-test every gate that passes.** A verification script that only recognises some spellings
   validates only those. `verify-admin-i18n-keys.cjs` once missed `getTranslations`, skipped 573 of
   1208 call sites, and still printed PASS.
5. **A `json` field cannot enforce anything inside itself.** Per-key `required`, `defaultValue` and
   `validationRules` inside a `json` field are inert; enforce in `beforeValidate`.
6. **Prevent IDOR and mass assignment.** Never accept `role`, `status`, `assignedAgent`, `customer`
   or `ownerId` from the client — derive them from `req.user`.

## See also

- [02-data-model.md](02-data-model.md) — the collections these rules protect
- [04-api-reference.md](04-api-reference.md) — the endpoints that enforce them
- [08-operations.md](08-operations.md) — the verification scripts that test them
