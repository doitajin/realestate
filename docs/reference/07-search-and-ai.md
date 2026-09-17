# Search, matching, reviews and AI

## 1. Public property search

Entry points: `/properties` and `/properties/search`, both rendering
`src/components/PropertySearchResults.tsx`, which calls `searchProperties()` in
`src/services/property.service.ts`. URL search parameters are the source of truth, so a search is
shareable and the back button behaves.

### Parameters

| Parameter | Meaning | Default |
|---|---|---|
| `purpose` | `sale` / `rent` / `lease` | `sale` |
| `propertyType` | Property type id | — |
| `location` | Location id | — |
| `project` | Project id | — |
| `developer` | Developer id | — |
| `agent` | Maps to `assignedAgent` | — |
| `minPrice`, `maxPrice` | Price range | — |
| `bedrooms`, `bathrooms` | Minimum count (`greater_than_equal`) | — |
| `minArea` | Minimum area | — |
| `furnished` | Furnishing equality | — |
| `sort` | See below | `newest` |
| `page` | 1-based page number | `1` |
| `lat`, `lng`, `radius` | Geo centre and radius in metres | radius `5000` |

The page size is fixed at 12.

### Query construction

Every query is constrained to `status = published` **and** `visibility = public`, then narrowed by
the equality filters above, `greater_than_equal` for counts and area, a price range, and
`amenities: { in: [...] }` (supported by the service even though the current UI parser does not
expose it).

### Sorting

`SORT_MAP` resolves `price-asc`, `price-desc`, `area-asc`, `area-desc`, `newest` (`publishedAt`
descending) and `relevance` (`featured` descending). `distance` and `distance-asc` are handled in
JavaScript after the geo refinement. An unknown sort value falls back to `newest`.

### Geo search

The MVP is deliberately **PostGIS-free** — coordinates are plain `latitude` / `longitude` columns.

1. Build a bounding box around the centre.
2. Fetch the whole box with `pagination: false`.
3. Refine with a Haversine distance in JavaScript.
4. Optionally sort by distance.
5. Paginate in memory.

This is fine at current inventory sizes but will not scale to a large national inventory; the SQL
path with a spatial index is sketched in `docs/09-search-module.md`.

Raw coordinates are never returned to the client. Only a rounded `distance` in metres appears on the
DTO, and `locationPrecision` (`exact` / `approximate` / `hidden`) governs coordinate exposure.

### Pagination

The non-geo path paginates in the database (12 per page, maximum 50). The geo path paginates in
memory, because the distance filter has already materialised the candidate set.

### Filter metadata

`getSearchFilterData()` derives the purpose, bedroom-count and furnishing options from the live
published inventory rather than from a hard-coded list, so a filter can never offer a value that
matches nothing.

## 2. Preference matching

`src/lib/propertyPreferenceMatch.ts` builds a query from a customer's stored preferences
(`buyRentPreference`, `budgetMin` / `budgetMax`, `preferredLocations[]`).

It is hierarchy-aware: a matched location is expanded **down** its parent tree (maximum depth 6), so
"looking in Muscat" also surfaces listings filed under a wilayat or area. Free-text address matching
is used as a fallback. `buildPreferenceConditions` is used on the customer dashboard to render the
"matches for you" block.

## 3. Saved searches and alerts

`propertyMatchesSavedSearch()` re-uses the search query builder against a stored search. When a
property transitions into `published`, `notifySavedSearchMatches` finds every `alertsEnabled` search
it matches and notifies each owner.

> `saved-searches.location` and `.propertyType` are localized **text** fields storing the related
> record's *id*, not a slug or name. The values are opaque in the admin UI, and because the fields are
> localized the same id is duplicated into every locale row. Treat this as a known schema quirk.

## 4. Vector search

Qdrant holds a `properties` collection (name configurable via `QDRANT_COLLECTION`). Embeddings come
from `src/lib/ai/embeddings.ts`:

| Provider | Model | Dimensions |
|---|---|---|
| Google | `text-embedding-004` | 768 |
| OpenAI | `text-embedding-3-small` | 1536 |
| Others | — | returns `null` (no embeddings) |

Properties are indexed on publication and in bulk via `GET|POST /api/admin/qdrant-sync`. Retrieval is
always filtered to `status = published`.

**Vector search is used only by the AI assistant.** The public search page never touches Qdrant, so a
Qdrant outage degrades the assistant but not the site.

## 5. Reviews and ratings

### Targets and criteria

| Target | Criteria (each 1–5) |
|---|---|
| Property | value, location, condition, accuracy |
| Agent | responsiveness, knowledge, professionalism |
| Project | value, amenities, constructionQuality, location |

Exactly one target relationship must be set. `normalizeReviewTarget` derives `targetType` and drops
the unused criteria group. For customers the target is immutable after create.

### Eligibility

`checkReviewEligibility` requires a real interaction with the target:

- a `completed` viewing for that target, **or**
- an enquiry in an engaged status — property: `viewing_scheduled`, `negotiating`, `converted`;
  agent: `qualified`, `negotiating`, `converted`; project: `contacted`, `qualified`,
  `viewing_scheduled`, `negotiating`, `converted`, or a completed viewing on any unit of the project.

`hasExistingReview` enforces one review per customer per target. Staff bypass both checks.

### Moderation

Customer submissions always start `pending` — nobody self-publishes. `verifiedInteraction`,
`sourceEnquiry` and `sourceViewing` are stamped automatically. Statuses are
`pending` / `approved` / `rejected` / `flagged`; `stampReviewModeration` records `moderatedBy` and
`moderatedAt` when staff change the status, and `moderationNote` is admin-only. The queue lives at
`/dashboard/admin/reviews` with the server actions `moderateReview` and `bulkModerate`.

### Rating roll-up

Only `approved` reviews count. `recomputeRatingSummary` recomputes the denormalized `ratingSummary`
(average, count, distribution, per-criterion averages) on the target after any write or delete, using
`context.skipRatingRecalc` to avoid infinite recursion.

### Interaction

- Helpful votes: `POST /api/reviews/[id]/helpful` — customers only, approved reviews only, one vote
  per user tracked in `helpfulVoters`.
- Agent responses: `POST /api/reviews/[id]/respond` — an agent may respond only to reviews about
  themselves, up to 1000 characters.
- JSON-LD: `buildAggregateRatingJsonLd` emits an `AggregateRating` block (ratingValue to one decimal,
  reviewCount, best 5 / worst 1) and returns `null` when there are no approved ratings.

## 6. AI assistant

`POST /api/ai/assistant` answers listing questions grounded only in published properties, streaming
the response. It powers the `ListingAssistant` widget on property pages and the `GlobalChatWidget`
site-wide.

- **Auth**: requires login (any active user) and enforces a per-user daily quota
  (`AI_DAILY_QUOTA`, default 50 for customers and 500 for staff) tracked in `ai-usage`.
- **Context**: Qdrant semantic retrieval when configured; otherwise raw listing context. Never
  internal notes, drafts or private listings.
- **Tools**: `createEnquiry` and `bookViewing`, scoped to the authenticated user, with consent
  enforced and one active viewing per property per day.
- **Limits**: request body and message count are capped.

### Central model configuration

The model, provider and key come from **Site Settings → AI**, which is the source of truth; the
`AI_*` environment variables are a backup. `src/lib/ai/config.ts` resolves this with a 30-second
cache, and `syncAIEnv()` keeps the environment in step so the Payload AI plugin sees the same key.

The same central model is injected into the Payload AI plugin via `generationModels`
(`src/lib/ai/pluginModel.ts`), resolved live per request, so field-level generation follows the
admin's choice instead of the plugin's hardcoded defaults. The plugin's per-field model picker is
disabled for all roles (`access.settings: () => false`).

`ai.model` is a **text** field, not a `select`, because the value is discovered live from the
provider — and a `select` field is a Postgres ENUM, which cannot store a value the migration did not
know about. Live discovery is exposed at `GET /api/ai/models`.

### Admin endpoints

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/ai/status` | Super-admin | Provider, model and source — never the key |
| `POST /api/ai/test-connection` | Super-admin | A live provider round-trip |
| `GET /api/ai/models` | Staff | Live model discovery (`?provider=&refresh=true`) |

`src/lib/ai/errors.ts` maps failures to an `AIError` code and a safe public error body, so a provider
error never leaks a key or an internal URL to the client.

## See also

- [03-features.md](03-features.md) — the user-facing feature list
- [04-api-reference.md](04-api-reference.md) — endpoint signatures
- [08-operations.md](08-operations.md) — configuring Qdrant and the AI provider
