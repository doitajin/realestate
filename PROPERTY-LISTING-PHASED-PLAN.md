# Property Listing Module — Phased Implementation Plan

**Source spec:** `docs/property-listing-module-fields(1).md` (§13–§43) + `docs/08-property-module.md`, `docs/05-payload-cms.md`
**Stack:** Next.js 16 (App Router) · Payload CMS v3 · PostgreSQL + PostGIS · Tailwind v4 + daisyUI v5
**Scope:** Property listing domain only (fields, relationships, dynamic config). Excludes frontend pages, search, CRM, viewings.

---

## 0. Current-codebase audit (before any build)

Collections present: `Users, Media, PropertyTypes, Locations, Amenities, Agents, Developers, Projects, Properties, Enquiries, ViewingRequests, Favorites, SavedSearches, Notifications, AgentApplications, AuditLogs, FeatureFlags`. Globals: `SiteSettings, SeoSettings`.

Real deviations from the spec found in `src/collections/`:

1. **`properties.features` → `relationTo: 'amenities'`** (`Properties.ts:273`). Bug. Spec §29 defines a distinct **Features** taxonomy (Balcony, Sea View, Smart Home…). No `Features` collection exists. → Create `Features` collection; repoint the relationship.
2. **`properties.currency`** (`Properties.ts:144`) is a per-property `select` (OMR). Spec §17 + Global Currency Rule forbid this: *"Property.currency must not be created as an independent property configuration field."* Currency is a **system setting** consumed by all modules. → Add a currency block to `SiteSettings` global; freeze + deprecate the property field (keep for stored-data compat, mark admin-only, enforce display reads global).
3. **Status set** (`Properties.ts:102`) missing `withdrawn`, `leased`, `approved` present but spec §16 also lists `leased`/`withdrawn`. Spec also wants **separate** controlled fields `publicationStatus`, `availabilityStatus`, `verificationStatus` rather than one status blob.
4. **`category`** is a free `select` on both `Properties` and `PropertyTypes` rather than derived from `propertyType.category` — fine, but subtype link is missing entirely.
5. `completionStatus` (Properties) vs `constructionStatus` (spec §25) — naming alignment needed.
6. **`package.json` mismatch:** `test` script nests `pnpm run test:int` while repo is npm-managed. Fix the nested call to `npm run` (or document pnpm) before the verification gate can be trusted.

---

## 1. Decisions needed (answer before Phase 1)

| # | Question | Recommended default |
|---|----------|---------------------|
| D1 | Create a dedicated `Features` collection (mirror Amenities) or reuse Amenities? | **New `Features` collection** (distinct taxonomy per spec §29) |
| D2 | Currency: move to global `SiteSettings` + freeze property field? | **Yes** — add global currency block, deprecate `properties.currency` |
| D3 | Reconcile status sets: spec §16 (`withdrawn`,`leased`) vs workflow doc 08 (no `withdrawn`/`leased`) | **Adopt spec §16** set; keep `rejected` |
| D4 | Agent assignment: keep single `assignedAgent` or add `agentAssignments[]` (primary/secondary, §42)? | **Add `agentAssignments[]`** to match spec; keep `assignedAgent` as primary for backward-compat query |
| D5 | Custom-field engine (§23–§26): build now or defer? | **Defer to Phase 7 as optional/expandable** — large, schema-flexible |
| D6 | Media: replace flat `media` upload array with structured `propertyMedia[]` (type/primary/sort/caption)? | **Add structured `propertyMedia[]` alongside**; migrate later |

---

## 2. Phases

### P0 — Critical corrections + global currency *(prerequisite)*
- [ ] **Create `Features` collection** (`src/collections/Features.ts`): mirror `Amenities` (name slug localized, icon, category, isActive, sortOrder), group "Master Data", super-admin CRUD.
- [ ] **Repoint** `Properties.features` → `relationTo: 'features'`.
- [ ] **`SiteSettings` currency block**: `defaultCurrencyCode`(OMR), `defaultCurrencyName`(Omani Rial), `defaultCurrencySymbol`(ر.ع.), `currencyPosition`(before/after), `currencyDecimalPlaces`(3), `currencyThousandSeparator`, `currencyDecimalSeparator`. Update accessible only by super_admin+admin.
- [ ] **Freeze `properties.currency`**: `admin.readOnly`, `access.update: fieldAdminOnly`, default OMR; add a `beforeValidate` hook that ignores non-global currency on save (display layer reads global). Add audit note.
- [ ] Fix `package.json` `test` nested `pnpm` → `npm`.
- **Verify:** `npm run generate:types && npx tsc --noEmit && npm run lint`

### P1 — Classification, status, identity expansion
- [ ] `Properties`: add `externalReference`(text, index), `shortTitle`(text localized), `internalTitle`(text, internal-only).
- [ ] **`PropertySubtypes` collection** (slug, name localized, `parent`→`property-types`, icon, isActive, sortOrder) — satisfies §2 configurable subtypes.
- [ ] `Properties`: add `propertySubtype`(rel→property-subtypes, conditioned on propertyType), `listingCategory`(select), `listingSource`(select: website/agent/import/portal), `ownershipType`(select: individual/company/developer — restricted/internal).
- [ ] Expand **`status`** to spec §16 full set: `draft, pending_review, approved, published, reserved, sold, rented, leased, withdrawn, expired, rejected, archived`.
- [ ] Add **separate controlled fields**: `publicationStatus`, `availabilityStatus`(controlled: vacant/occupied/available_soon/under_offer/reserved), `verificationStatus`(unverified/verified/rejected).
- [ ] Align `condition`→ keep; rename internal concept to match `propertyCondition` where referenced.
- **Verify:** types + lint + `npm run test:int`

### P2 — Pricing & monetary internals
- [ ] Add `priceType`(fixed/negotiable/on_request), expand `pricePeriod`(add `quarterly`,`half_yearly`).
- [ ] Add `minimumPrice`, `depositAmount`, `serviceCharge`, `maintenanceFee`, `hoaFee` (numeric, no currency field).
- [ ] Add **internal-only** `commissionAmount`, `commissionType`(fixed/percent) — `access.read/update: fieldInternalOnly`.
- [ ] Validation: `price > 0` on publish; `area/bedrooms/bathrooms >= 0` (some exist).
- [ ] Pricing display helper in `@/lib` reads `SiteSettings` currency to format any numeric price (used by cards/detail later).
- **Verify:** types + lint + int test for currency formatter + validation hook

### P3 — Location & geographic completeness
- [ ] Property-level **address group** (per spec §18, distinct from `Locations` taxonomy): `country, governorate, wilayat, city, area, neighborhood, street, buildingName, buildingNumber, floorNumber, unitNumber, postalCode, landmark, addressLine` (text fields, localized where user-facing).
- [ ] Add `mapZoom`, `locationAccuracy` to `Properties` (complement existing lat/long). Keep lat/long as the PostGIS source; note `locationPoint` is derived (no native POINT in Payload postgres — store lat/long, query via ST_MakePoint in service layer if spatial queries needed).
- [ ] `Locations` taxonomy already supports governorate→neighborhood hierarchy via `parent` — confirm seed data covers Oman governorates/wilayats.
- **Verify:** types + lint

### P4 — Property details: areas, rooms, type-specific, construction, floor, orientation/views
- [ ] **Areas:** `builtUpArea, carpetArea, saleableArea, balconyArea, terraceArea` (+ existing `area`,`plotArea`).
- [ ] **Residential:** `masterBedrooms, guestBathrooms, livingRooms, diningRooms, kitchens, maidRooms, maidBathrooms, studyRooms, storageRooms, laundryRooms, parkingSpaces`.
- [ ] **Commercial:** `officeRooms, retailArea, warehouseArea, showroomArea, loadingBays, ceilingHeight, powerCapacity`.
- [ ] **Land:** `plotNumber, landUse`(residential/commercial/industrial/agricultural/mixed_use), `zoning, frontage, depth, roadWidth, numberOfRoads, cornerPlot`(bool), `buildableArea, far, allowedFloors`.
- [ ] **Building:** `numberOfFloors, numberOfUnits, numberOfParkingSpaces, buildingCondition, elevatorCount`.
- [ ] **Construction:** `yearRenovated, constructionStatus`(ready/under_construction/off_plan/renovation), `constructionQuality, architect`.
- [ ] **Furnishing:** `furnishingStatus`(exists) + `furnishingDescription`(textarea).
- [ ] **Floor:** `floorNumber, totalFloors, floorPlanAvailable`(bool), `tower, buildingBlock`.
- [ ] **Orientation & views:** `orientation`(8-way select), `viewType`(hasMany multi-select: sea/mountain/garden/pool/city/street/community/park).
- [ ] Use Payload `tabs`/`groups` + `admin.condition` to show only type-relevant fields.
- **Verify:** types + lint + `npm run test:int`

### P5 — Media, documents, utilities, legal, availability
- [ ] **`propertyMedia[]`** structured array (per D6): `{ mediaId(rel→media), mediaType(image/video/virtual_tour/floor_plan/document/brochure), isPrimary(bool), sortOrder, caption, altText }`; keep legacy `media` for migration.
- [ ] **Videos:** `videos[]`(url, provider youtube/vimeo/self, thumbnail, duration, caption). **Virtual tours:** `virtualTours[]`(url, provider, thumbnail). **Floor plans:** `floorPlans[]`(title, file, floor, area, bedrooms, bathrooms, sortOrder).
- [ ] **`propertyDocuments[]`**: `{ type(rel→document-types or dynamic select), accessLevel(public/customer/agent/manager/admin/super_admin), file(rel→media), required }`.
- [ ] **`Utilities` collection** (configurable registry: electricity/water/sewage/internet/gas/central_ac) + `Properties.utilities[]` join `{ utility(rel), availability(available/not_available/unknown), details }`.
- [ ] **Legal/ownership (restricted/internal):** `titleDeedReference, municipalityReference, propertyRegistrationNumber, ownerReference, legalStatus` — `access.read/update: fieldInternalOnly`.
- [ ] **Availability:** `availableFrom, availableTo`(date), `occupancyStatus, tenantStatus`(controlled).
- **Verify:** types + lint + int test

### P6 — SEO, publishing, agent assignment, ownership, in-record history
- [ ] Confirm `plugin-seo` meta fields present on `properties` (already enabled in `payload.config.ts:72`).
- [ ] Publishing: `publishedAt`(exists), `expiresAt`(exists), add `verifiedAt`.
- [ ] **`agentAssignments[]`** (per D4): `{ agent(rel→users,filter role=agent), assignmentType(primary/secondary), assignedBy, assignedAt, isPrimary }`; keep `assignedAgent` synced as primary for existing queries/hooks.
- [ ] **Ownership (optional/private):** `ownerId, ownerType`(individual/company/developer) — internal.
- [ ] **`statusHistory[]`** on property (in-record timeline): `{ from, to, changedBy, changedAt, reason }` — complements `AuditLogs`.
- **Verify:** types + lint + int test for assignment sync hook

### P7 — Dynamic configuration & custom fields *(optional/expandable)*
- [ ] **`FeatureCategories` / `AmenityCategories` collections**; repoint `Features.category`/`Amenities.category` from free text → `relationTo` category (spec §6/§8 full CRUD).
- [ ] **`DocumentTypes` collection** (dynamic) + access levels controlled by RBAC.
- [ ] **Status-transition rules:** add `WorkflowSettings` (or section in `SiteSettings`) storing allowed transitions; enforce server-side in a `beforeChange` hook (spec §5: invalid transitions rejected).
- [ ] **Custom-field engine (D5):** `PropertyCustomFields` collection (definition: name, key, field_type, status, required, default, placeholder, help_text, sortOrder, unit, options, validation_rules, property_types, visibility) + `Properties.customFieldValues` group keyed by field key; render dynamically in admin via a custom component. **Defer if D5 = later.**
- **Verify:** types + lint + `npm run test`

---

## 3. Verification gate (per phase)

Run after each phase (from repo root):

```bash
npm run generate:types      # regenerate payload-types.ts
npx tsc --noEmit            # type-check whole project
npm run lint                # eslint
npm run test:int            # vitest integration suite (gate)
```

E2E (`npm run test:e2e`, Playwright) requires a running dev server + browser — run only at the end of a phase cluster, not as the per-change gate.

Manual spot-check for at least P0, P1, P4, P5:
```bash
npm run dev                 # http://localhost:3000/admin
```
Verify the affected collection renders correctly in the Payload admin (field groups/tabs, conditional visibility, internal-only fields hidden from agents).

## 4. Out of scope (explicitly not in this plan)
- Frontend listing/cards/detail pages, search filters, map UI.
- Lead/CRM, enquiry, viewing-request workflows (separate modules).
- Customer/agent portal screens.
- Seed-data population beyond Oman governorate/wilayat hierarchy (P3 note).
