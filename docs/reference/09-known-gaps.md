# Known gaps and open work

Honest inventory of what is not finished, not wired, or knowingly fragile. Ordered by risk.

## 1. Data retention and permanent erasure — implemented (2026-09-21)

**Status:** resolved. The policy is published and the enforcement now exists.

`scripts/retention-cleanup.ts` was written and is scheduled by `scripts/job-runner.ts` (the first
recurring-job runner this project has — see gap #13). `POST /api/privacy/delete` disables the account,
clears sessions, stamps `deletionRequestedAt`, and logs an in-progress `deletion` request; the
retention job now picks that up after the 30-day grace period and erases the account.

The job enforces the published schedule (rendered on `/privacy`):

| Data | Stated retention | Enforcement |
|---|---|---|
| Active accounts | Until deletion is requested | (handled by the deletion request path) |
| Inactive accounts | 2 years | anonymised in place |
| Enquiries and viewings | 5 years | enquiries anonymised; viewing requests deleted |
| Saved searches | 1 year | deleted when inactive |
| Notifications | 90 days | deleted |
| Consent records | Retained as proof of consent | never touched (subject link detached on erasure) |
| Deleted accounts | Erased or anonymised 30 days after the request | anonymised in place (non-reversible token) |

Erasure is **anonymisation in place**, not a hard delete: the `users` row is kept so relationships
stay valid and no FK is violated, but all PII is stripped and the email becomes a non-reversible,
non-deliverable token. Dry-run by default; `--apply` to mutate; every write is transactional and
idempotent. `docs/oman-regulatory-compliance-audit.md` §1.7 documents the job and the scheduler.

**Residual note:** `licence-expiry-check.ts` (gap #13's sibling) is still absent — register it in
`scripts/job-runner.ts` `JOBS` once written.

## 2. `FeatureFlags` — removed (2026-09-21)

**Status:** resolved. Collection deleted; nothing read it.

The collection, its `enabled` / `environment` / `rollout` fields, the admin quick-action link, and the
i18n labels were all removed. No runtime consumer ever existed (no `isFeatureEnabled` helper), and
access gating is done entirely by the hard-coded role/feature sets in `src/access/index.ts` and
`src/lib/routeGuard.ts`. The two batch migrations that happened to create `feature_flags_locales`
(`.223000`) and drop its flat columns (`.230000`) had their `feature-flags` entries removed so fresh
installs stay clean, and a dedicated drop migration `20260921_223900_drop_feature_flags.ts` reclaims
the orphan `feature_flags` / `feature_flags_locales` tables (+ the inert `feature-flagsID` column in
`payload_locked_documents_rels`). **Applied to the live Aiven `defaultdb` on 2026-09-21 via a raw `pg`
client** (the migration file's SQL mirrored directly) — `payload migrate` is unusable here because
`payload_migrations` is stuck in a `dev`/batch `-1` state and replays all 24 migrations; the raw-`pg`
path is this repo's established apply method (cf. `scripts/apply-locale-migration.ts`).

**Why remove, not wire:** there was no staged-rollout use case, so a flag system would have been dead
surface area. A non-functional switch is worse than no switch.

## 3. The Payload AI plugin cannot be enabled on the current Payload version

**Status:** blocked upstream.

`@ai-stack/payloadcms` 3.68.0 is not compatible with Payload 3.88.0 and causes **blank admin form
fields** when active. `AI_PLUGIN_ENABLED` must stay unset. The central-model bridge
(`src/lib/ai/pluginModel.ts`) is written and ready, but only exercised when the plugin loads.

The *central* AI model and the customer-facing assistant are unaffected and work today.

**Impact:** no field-level Compose / Proofread / Translate / Image-generation actions in the admin
panel. Re-check on each `@ai-stack/payloadcms` release.

## 4. Enum slugs leak into Arabic notification bodies

**Status:** gap with a known shape.

Template tokens such as `{{enquiryType}}` render the raw slug — `general` — inside the Arabic body
instead of the localized label. Fixing it requires two things together:

1. Per-locale `templateData`, so the token is resolved per locale rather than once.
2. Enum labels reachable from the **legacy** catalogue that `t()` reads. `ENUM_GROUPS` currently lives
   in `messages/*.json` under `enums`, which `t()` cannot see.

Partial fixes will not work: fixing the locale resolution alone still ships an English slug.

## 5. `verify-locale-parity.ts` fails on 4 pre-existing gaps

**Status:** known red gate — reduced from 18 on 2026-09-24.

The gate is correct — it fails on CMS **content** that has no Arabic translation yet. Until it is
done, the gate cannot be used as a clean pass/fail signal, which weakens every other gate that runs
alongside it.

**Resolved on 2026-09-24 (18 → 4).** Three distinct fixes, because the original 18 were not all the
same kind of problem:

1. **Missing content (7 paths).** `scripts/seed-arabic.ts` had never been extended to
   `amenity-categories`, `feature-categories`, `utilities`, `property-subtypes`, `document-types`
   (`name` **and** `description`) or the two `locations` rows `salalah-city` / `sohar-city`. Added.
2. **Mis-modelled fields (5 paths).** `users.phone`, `agents.phone`, `agent-applications.phone`,
   `developers.website` and `enquiries.message` were `localized: true` but are locale-independent by
   nature: a phone number and a URL read identically in every language, and `message` is free text
   the *customer* typed. Localizing `message` was wrong in **both** directions — an Arabic submission
   leaves the `en` row empty, so the default locale renders blank. Un-localized by
   `src/migrations/20260924_140000_unlocalize_identity_fields.ts`, applied with
   `scripts/apply-locale-migration.ts --target unlocalize-identity`. This is the model
   `audit-localized-flags.ts` already declared in its `IDENTIFIER_PATTERN`.
3. **The `localized + required` blocker (2 paths).** `agents.bio` could never be written because
   `agents.name` is `localized: true` **and** `required: true`, so Payload rejected an `ar` write that
   omitted it ("This field is required"). Resolved by writing the Arabic *form* of each name
   (`أحمد البلوشي`) — genuine content on an Arabic-first site, not a duplicated value. `phone` was
   un-localized instead, per (2).

**The 4 remaining paths are not translation gaps — they are data-quality gaps:**

| Path | Rows | Why |
|---|---|---|
| `media.alt` | 112 | Values are filename-derived placeholders (`ChatGPT Image Sep 13, 2026, 02_28_54 PM.png`), not alt text |
| `media.caption` | 111 | Same — the caption was seeded from the filename |
| `users.name` | 26 | Mostly test fixtures (`Probe Cust`, `Agent a`, `C`) plus 5 real names. The field is `localized + required`, so a partial fill does not close the path |
| `agent-applications.fullName` | 1 | A single test submission (`Ajin A`) |

`media.alt` / `media.caption` are *correctly* localized fields — alt text should be translated for
accessibility. The problem is that no real alt text was ever authored. Closing those two needs either
real per-image alt text or a decision to un-localize the field; neither is a translation task.
`users.name` and `agent-applications.fullName` need the test fixtures cleaned or removed first.

## 6. `npm run typecheck` is red for unrelated reasons

**Status:** known red gate.

`tests/int/*` carries 16 pre-existing type errors (localized `{en}` vs `string` mismatches, and
`payload.create` overload resolution). Until they are fixed, `tsc --noEmit` must be scoped to `src`
and `scripts` to be meaningful.

## 7. End-to-end tests are configured but absent

**Status:** gap.

`playwright.config.ts` exists and `npm run test:e2e` is wired into `npm test`, but `tests/` contains
only `unit/` and `int/`. There are no Playwright spec files, so the E2E stage passes vacuously.

Given the number of defects that only reproduce in a browser (session identity, MFA, RTL layout, map
interaction), this is the largest untested surface.

## 8. Reference generation is not concurrency-safe

**Status:** mitigated, not solved.

`nextReferenceSequence()` fixed the serious bug — the old count-based scheme re-issued taken numbers
whenever the table had a gap, producing a 500 on the public lead form. It reads the highest issued
reference instead.

It is still a read-then-write pair, so two simultaneous creates can still collide. A database
`nextval` sequence per prefix would close the window.

## 9. Geo search does not scale

**Status:** accepted MVP trade-off.

The public search is PostGIS-free by design. A radius query fetches the entire bounding box with
`pagination: false`, refines with a Haversine distance in JavaScript, and paginates in memory. That is
acceptable at current inventory size and will not be at national scale.

The SQL path with a spatial index is sketched in `docs/09-search-module.md`.

## 10. Schema quirks worth knowing

Not bugs, but they will surprise you:

| Quirk | Detail |
|---|---|
| `properties.status` and `properties.publicationStatus` | Two parallel fields; `publicationStatus` is admin-only. Confirm which one a query should filter on |
| `saved-searches.location` / `.propertyType` | Localized **text** fields storing a relation **id**. Opaque in the admin UI, and duplicated per locale row |
| `developers.website` | Marked `localized` although it is a URL |
| `utilities.slug` | Unique but not indexed, unlike its sibling taxonomies |
| `ai-usage` | Hidden from the admin nav but still reachable by direct URL |
| `ai.model` | Deliberately `text`, not `select` — a `select` is a Postgres ENUM and cannot hold discovered values |

## 11. Stale documentation

| Document | Problem |
|---|---|
| `docs/i18n-hardcoded-audit.md` | 120 KB and out of date. Treat as historical, not as a current audit |
| `docs/01`–`15` | These are the original **specifications**, written before implementation. Some are ahead of the code, some behind. This `docs/reference/` set describes what the code actually does |
| `README.md` | Was still the stock Payload template README until it was rewritten |

## 12. No notification digest or batching

Every notification event sends immediately. There is no digest, no batching window, and no
per-user delivery-frequency preference. At higher volume this will become an email-fatigue and
deliverability problem.

## 13. Smaller items

- No outbound webhook or third-party integration surface beyond the documented API routes.
- No per-user notification preferences (which types, which channels).
- No scheduled job runner at all — the retention job (§1) would be the first thing that needs one.
- `scripts/timing-probe.ts` is a diagnostic with no documented purpose.

## Suggested order of work

1. ~~**`retention-cleanup.ts` plus a scheduler** — done (2026-09-21). The only item with a regulatory deadline attached.~~
2. ~~**Wire or remove `FeatureFlags`** — removed (2026-09-21). No runtime consumer existed, so the collection, nav link, i18n labels and the orphan DB tables were deleted.~~
3. ~~**Playwright E2E coverage for auth, MFA and booking** — closed (2026-09-21). Six specs added (`tests/e2e/{auth,mfa,booking}.spec.ts` + helpers + global setup/teardown); typechecked and discovered by `npx playwright test --list`. A full run against a live server is still outstanding.~~
4. **Fix the `tests/int` type errors** so `npm run typecheck` becomes a real gate again.
5. **Fill the Arabic content** so `verify-locale-parity.ts` can go green — mostly done (18 → 4
   paths on 2026-09-24). The 4 that remain are data-quality gaps, not translations: placeholder
   media alt/caption text and test-fixture names. See §5.
6. **Per-locale `templateData` plus reachable enum labels** for the notification token leak.
7. **`nextval`-based reference sequences** to close the last concurrency window.

## See also

- [01-architecture.md](01-architecture.md) — the design these gaps sit inside
- [06-i18n.md](06-i18n.md) — the i18n mechanics behind items 4 and 5
- [08-operations.md](08-operations.md) — the gates referenced above
