# Phased Plan — Step-by-Step, Column-Based Add Property Form

**Status:** Plan only. Do not implement until instructed.
**Scope:** Restructure the **Payload admin Create/Edit Property** form (`src/collections/Properties.ts`) from one long flat scroll of ~96 fields into a staged, tabbed, multi-column layout — a "step process" with "easily columns" — so agents and admins fill properties without scrolling endlessly.

---

## Context

- The "add property" form is the **Payload admin edit screen** for the `properties` collection. It is auto-generated from ~96 field definitions in `src/collections/Properties.ts` (lines 40–1154) and rendered as a single vertical scroll. There is **no custom add-property page** today — agents create via `/admin` and submit via `/api/properties/submit`.
- Pain: every field (identity, classification, pricing, location, areas, rooms, building, construction, media, legal, SEO…) is stacked top-to-bottom. Long, hard to scan, easy to miss required fields, and the screen is dominated by rarely-used internal/admin fields.
- Fix approach (low-risk, config-only): wrap the existing fields in Payload **`tabs`** (so each logical group is its own "step") + **`row`** fields for horizontal 2-column grouping (presentational-only, Admin Panel only — see https://payloadcms.com/docs/fields/row) + **`collapsible`** groups for optional sub-sections. No data migration, no new API, no custom React wizard — purely a field-schema reorganization. Payload's own validation/slug/reference hooks keep working unchanged. `row` does not alter data shape, so every field name, accessor, and hook stays exactly as today.
- Admin/internal-only fields (`fieldInternalOnly` / `fieldAdminOnly` / `fieldWriteAdmin`) are concentrated into a dedicated **"Internal / Admin"** tab so the agent-facing flow stays clean.

### Why tabs + row + collapsible (not a custom wizard)
- A true Next/Back wizard with per-step validation gating requires a custom `admin.components.Edit` view (React) — heavier, riskier, and duplicating validation logic Payload already owns.
- Payload native **`tabs`** give the same mental "step" navigation (click a group, see only its fields) with zero behavior change. Horizontal tab bar = the steps.
- Within each tab, **`type: 'row'`** is the canonical way to place fields side-by-side (https://payloadcms.com/docs/fields/row). A `row` is presentational-only: it arranges its nested `fields` next to each other horizontally and does not create a nested data object. On desktop the fields in a row sit in columns; on mobile they stack. This is exactly the "easily columns" requirement, and it's more reliable than `width` alone.
- Inside each `row`, give the children `admin: { width: '50%' }` (the pattern shown in the Row docs: two `50%` fields = a clean 2-up column). Full-width fields (richText, groups, arrays, the map UI) are placed outside rows.
- This directly satisfies "step process" (tabs) + "easily columns" (rows) with no new runtime code and no data migration.

---

## Field inventory → proposed tab groups

> Field names are taken verbatim from `Properties.ts`. Each tab is a `type: 'tabs'` child `Tab` with a `label`. Inside each tab, scalars are grouped into **`row`** blocks (two `50%` fields per row) for the 2-column layout; long-text, groups, arrays, and the UI (`locationPicker`) stay full-width outside rows.

### Tab 1 — Basic Info
- Row: `title`(req, loc) + `shortTitle`(loc)
- Row: `slug`(auto, req) + `externalReference`
- `shortDescription`(loc, textarea) — full width
- `description`(richText) — full width
- Row: `purpose`(req) + `category`
- Row: `propertyType`(req) + `propertySubtype`(filtered)
- Row: `listingCategory` + `listingSource`
- Row: `status`(default draft) + `visibility`(req)
- `internalTitle`(admin-only) — full width

### Tab 2 — Pricing & Fees
- Row: `price`(req) + `priceType`
- Row: `pricePeriod` + `originalPrice`
- Row: `minimumPrice` + `depositAmount`
- Row: `serviceCharge` + `maintenanceFee`
- Row: `hoaFee` + `commissionAmount`(admin)
- `commissionType`(admin) — full width

### Tab 3 — Location & Map
- `location`(rel, req) — full width (relationship dropdown)
- Collapsible **Address** (initCollapsed): rows of country|governorate, wilayat|city, area|neighborhood, street|buildingName, buildingNumber|floorNumber, unitNumber|postalCode, landmark|addressLine(loc)
- Row: `latitude` + `longitude`
- Row: `mapZoom` + `locationPrecision`
- `locationPicker`(UI) — full width (existing custom map component)

### Tab 4 — Areas
- Row: `area` + `builtUpArea`
- Row: `carpetArea` + `saleableArea`
- Row: `plotArea` + `balconyArea`
- Row: `terraceArea` + `areaUnit`

### Tab 5 — Rooms & Layout
- Common rows: `bedrooms`|`masterBedrooms`, `bathrooms`|`guestBathrooms`, `livingRooms`|`diningRooms`, `kitchens`|`maidRooms`, `maidBathrooms`|`studyRooms`, `storageRooms`|`laundryRooms`, `parkingSpaces`| (single)
- Collapsible **Commercial** (condition `category==='commercial'`): rows of `officeRooms`|`retailArea`, `warehouseArea`|`showroomArea`, `loadingBays`|`ceilingHeight`, `powerCapacity`| (single)
- Collapsible **Land** (condition `category==='land'`): rows of `plotNumber`|`landUse`, `zoning`|`frontage`, `depth`|`roadWidth`, `numberOfRoads`|`cornerPlot`, `buildableArea`|`far`, `allowedFloors`| (single)

### Tab 6 — Building & Construction
- Row: `numberOfFloors` + `numberOfUnits`
- Row: `numberOfParkingSpaces` + `buildingCondition`
- Row: `elevatorCount` + `yearBuilt`
- Row: `yearRenovated` + `constructionStatus`
- Row: `constructionQuality` + `architect`
- Row: `furnishing` + `furnishingDescription`
- Floor rows: `floorNumberLevel`|`totalFloors`, `tower`|`buildingBlock`, `floorPlanAvailable` (checkbox, single)
- Row: `orientation` + `viewType`(hasMany)

### Tab 7 — Features & Amenities
- `amenities`(rel hasMany) — full width
- `features`(rel hasMany) — full width
- Collapsible **Utilities** (initCollapsed): `utilities` array (row: `utility`|`availability`, `details` full width)

### Tab 8 — Availability & Status
- Row: `availabilityStatus` + `publicationStatus`
- Row: `verificationStatus`(admin-write) + `occupancyStatus`
- Row: `availableFrom` + `availableTo`
- `tenantStatus` — full width

### Tab 9 — Media & Documents
- `propertyMedia`(array) — full width
- `videos`(array) — full width
- `virtualTours`(array) — full width
- `floorPlans`(array) — full width
- `mediaLegacy`(upload hasMany) — full width
- `propertyDocuments`(array) — full width

### Tab 10 — Agent / Project / Owner
- Row: `project`(rel) + `developer`(rel)
- `agentAssignments`(array) — full width
- `assignedAgent`(rel) — full width
- Row: `ownerId`(admin) + `ownerType`(admin)
- Collapsible **Legal** (admin, initCollapsed): rows of `titleDeedReference`|`municipalityReference`, `propertyRegistrationNumber`|`ownerReference`, `legalStatus`| (single)

### Tab 11 — Internal / Admin (admin + super_admin only)
- Row: `reference`(readOnly) + `propertyCondition`
- `statusHistory`(readOnly array) — full width
- Row: `featured` + `featuredUntil`
- Row: `publishedAt` + `expiresAt`
- Row: `verifiedAt`(admin-write) + `customFieldValues`(json)
- Row: `internalNotes`(admin) + `rejectionReason`(admin)

> Note: Tabs themselves don't take `access`, but a tab's **fields** already carry their own `fieldInternalOnly`/`fieldAdminOnly` access — agents simply won't render those fields. The "Internal / Admin" tab becomes near-empty for agents, which is acceptable; optionally hide it entirely by moving those fields into a `collapsible` with `admin: { condition: (data, { user }) => user?.role !== 'agent' }`.

---

## Approach / mechanics

- **Tabs:** wrap all existing field objects in `fields: [ { type: 'tabs', tabs: [ { label, fields: [...] }, ... ] } ]`. No field names change → no data migration, no hook changes.
- **Rows (the columns):** inside each tab, group scalar fields (text/number/select/date) into `type: 'row'` blocks, each containing two children with `admin: { width: '50%' }` (per https://payloadcms.com/docs/fields/row). `row` is presentational-only — it does NOT create a nested data object, so saved documents keep their flat shape and every existing accessor/hook keeps working. Full-width fields (richText, `address` group, `array`s, `relationship` multi-selects like `amenities`/`features`/`viewType`, and the `locationPicker` UI) are placed **outside** rows.
- **Collapsibles:** optional sub-sections (Address, Commercial, Land, Utilities, Legal) become `type: 'collapsible'` with `admin: { initCollapsed: true }` to keep the initial view compact.
- **Conditional fields** (`category === 'commercial'` / `'land'`) already use `admin.condition` — preserved inside their collapsible.
- **Ordering / required untouched:** `required`, `defaultValue`, `index`, and `access` stay exactly as today. Slug auto-generation (`generatePropertySlug`), reference/dates (`setPropertyReferenceAndDates`), status transition (`enforceStatusTransition`), agent sync (`syncPrimaryAgent`) hooks are **not touched**.

---

## Phased implementation

### Phase 1 — Scaffold tabs (structure only)
- Edit `src/collections/Properties.ts`: replace the flat `fields: [...]` array with `fields: [ { type: 'tabs', tabs: [ /* 11 Tab blocks from inventory */ ] } ]`.
- Move every existing field object into the matching tab's `fields` array **verbatim** (no edits yet) so the build still passes and nothing is lost.
- Verify: `npx tsc --noEmit` and `npm run build` succeed; `npm run lint` clean.

### Phase 2 — Add rows (the "columns")
- Group scalar fields into `type: 'row'` blocks with two `admin: { width: '50%' }` children per row (per the Payload Row docs) across all tabs.
- Keep full-width (outside rows): `description`, `shortDescription`, `address` group, `locationPicker`, `propertyMedia`, `videos`, `virtualTours`, `floorPlans`, `propertyDocuments`, `agentAssignments`, `amenities`, `features`, `viewType`, `statusHistory`, `location`.
- Verify tab-by-tab render in `npm run dev` admin (`/admin`) → Create Property shows 2-column rows; confirm a saved record still has flat keys (no `row` wrapper in data).

### Phase 3 — Collapsibles + conditionals + admin tab guard
- Wrap Address / Commercial / Land / Utilities / Legal in `type: 'collapsible'` (`initCollapsed: true`).
- Confirm conditional `category` logic still hides Commercial/Land correctly.
- Guard the "Internal / Admin" tab contents so agents (role `agent`) don't see internal-only fields (rely on existing field `access`; optionally `condition` on the collapsible).
- Verify: log in as agent → Internal/Admin fields absent; as admin → present.

### Phase 4 — Polish & a11y
- Tab labels ordered by agent workflow: Basic → Pricing → Location → Areas → Rooms → Building → Features → Availability → Media → Agent/Owner → Internal.
- Ensure every `required` field is reachable without scrolling past optional ones (put required fields first in each tab).
- Spot-check mobile (single column stacks) in admin responsive view.
- Verify: `npm run build` + `npm run lint` green; create a test property across all tabs and submit via `/api/properties/submit` to confirm payload shape unchanged.

---

## Files touched
| File | Change |
|------|--------|
| `src/collections/Properties.ts` | Restructure `fields` into `tabs` + `collapsible` + `width:'50%'`. No field renames, no hook changes. |
| (none else) | Pure schema reorganization — no API, component, migration, or lib changes. |

## Verification (real, not claimed)
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → clean.
- `npm run build` → Payload build succeeds (collection compiles).
- `npm run dev`, open `/admin` → Create Property: 11 tabs render; scalar fields in 2 columns; Commercial/Land collapsibles hidden unless `category` set; agent login hides Internal/Admin fields; test create + `/api/properties/submit` returns `pending_review`.

## Out of scope
- Custom frontend agent "wizard" with Next/Back gating (would need a React `Edit` component — possible later Phase if desired).
- Changing validation rules, field names, or the submit/review API.
- Customer-facing public submit form (none exists today).
