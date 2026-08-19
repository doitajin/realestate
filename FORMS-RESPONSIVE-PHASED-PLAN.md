# Phased Plan — Responsive, Multi-Column Consistency Across All Forms

**Status:** Plan only. Do not implement until instructed.
**Scope:** Apply a consistent responsive, multi-column layout to **every form** in the app — both (a) Payload admin collection edit screens and (b) frontend/agent React forms — so none of them are a single long vertical scroll on desktop, and all collapse cleanly to a single column on mobile. Includes 3-column capability where it helps.

---

## Context

The "all forms are the same — large scroll" complaint covers two distinct form populations:

1. **Payload admin collection edit screens** (`src/collections/*.ts`). These are auto-generated from flat `fields: [...]` arrays and render as one long vertical scroll in `/admin`. Today only `Properties.ts` has been reorganised (11 tabs + `row` 2-columns). The other **26 collections are still flat single-column scrolls**: `Users`, `Projects`, `Developers`, `Enquiries`, `Agents`, `AgentApplications`, `AgentAvailability`, `Locations`, `ViewingRequests`, `FollowUps`, `LeadActivities`, `SavedSearches`, `PropertyTypes`, `PropertySubtypes`, `PropertyCustomFields`, `Amenities`, `AmenityCategories`, `Features`, `FeatureCategories`, `Utilities`, `DocumentTypes`, `Media`, `Notifications`, `Favorites`, `AuditLogs`, `FeatureFlags`. Field counts range 2–18 (see inventory below).

2. **Frontend / agent React forms** (`src/components/*.tsx`, `src/app/(frontend)/*.tsx`). These use daisyUI (`input`, `select`, `textarea`, `form-control`) and are **single-column** with `max-w-md` / `max-w-lg` + `flex flex-col gap-*`. Examples: `EnquiryForm`, `ViewingRequestForm`, `ProfileForm` (only budget min/max is a 2-col grid), `SaveSearchForm`, `ReviewProperty`, `FollowUpForm`, `AddActivityForm`, `AvailabilityForm`, the auth pages (`login`, `register`, `forgot-password`, `reset-password`), `become-an-agent`.

### The two behaviors we want
- **Admin collections:** group related fields into **`tabs`** ("steps") and lay scalar fields out with **`row`** (2-col) and **`width:'33%'`** (3-col) — same pattern already proven on `Properties.ts`. `row`/`tabs`/`collapsible` are presentational-only, so data shape and hooks are untouched.
- **React forms:** replace `flex flex-col` + `max-w-md` wrappers with a shared **`FormGrid`** component that uses `grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-*` and lets each `FormField` optionally span 2/3 columns. This gives responsive 1→2→3 columns with zero per-form duplication, and a consistent look.

### Field inventory (collections, `name:` count) — all candidates except Properties (done)
```
Users 18 · Projects 14 · AgentApplications 13 · Enquiries 13 · SavedSearches 12
ViewingRequests 11 · Locations 10 · AgentAvailability 10 · FollowUps 9
LeadActivities 8 · AuditLogs 8 · Agents 7 · DocumentTypes 7 · Media 7
Amenities 6 · FeatureFlags 6 · Features 6 · PropertySubtypes 6 · AmenityCategories 5
Developers 5 · FeatureCategories 5 · Utilities 5 · PropertyCustomFields 17 · PropertyTypes 7
```

---

## Approach / mechanics

### A. Payload admin collections
- Wrap each collection's `fields` in `type:'tabs'` with 1–4 labelled tabs (only split when ≥ ~8 fields; small collections like `Developers` (5) / `Utilities` (5) get **2-col rows without tabs** — tabs add no value at that size).
- Inside tabs, group scalars into `type:'row'` blocks. For triples (e.g. `day`/`start`/`end`), put three `admin:{width:'33%'}` children in one `row` (the 3-column ask). Short text/number/date/select pairs get `width:'50%'`.
- Keep full-width (outside rows): `richText`, `group`, `array`, `hasMany` relationship multi-selects, `upload`/`media`, `ui` components, long `textarea`.
- Wrap optional/secondary sub-groups in `type:'collapsible'` (`initCollapsed:true`) — e.g. Users' MFA/verification internals, Enquiries' internal notes.
- **Preserve exactly:** `required`, `defaultValue`, `index`, `access`, `condition`, and all hooks. No renames, no migration.
- Use the same grouping logic already applied to `Properties.ts` as the reference template.

### B. Frontend / agent React forms
Introduce **one shared layout primitive** so every form gets responsive columns for free:

- **`src/components/FormGrid.tsx`** (new):
  ```tsx
  export const FormGrid = ({ children, cols = 2 }: { children: React.ReactNode; cols?: 1 | 2 | 3 }) => (
    <div className={[
      'grid gap-4',
      cols === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2',
      cols === 3 ? 'xl:grid-cols-3' : '',
    ].join(' ')}>{children}</div>
  )
  ```
- **Extend `src/components/FormField.tsx`** with an optional `span?: 1 | 2 | 3` prop that adds `sm:col-span-2 xl:col-span-3` as needed, and full-width by default for `textarea`/`richText`.
- Migrate each form:
  - Replace `form className="... flex flex-col gap-* max-w-md"` → `form` + `<FormGrid cols={N}>` with fields as `FormField` children.
  - Auth pages (login/register/forgot/reset): 1–2 `cols` depending on field count.
  - `ProfileForm`: keep the existing `fieldset` but put the budget pair + preferences into `FormGrid cols={2}`; keep `max-w` on the form for readability.
  - `EnquiryForm` / `ViewingRequestForm`: short → `cols={2}`.
  - `become-an-agent` (most fields): `cols={3}` with `span` for message/long text.
  - Agent forms (`FollowUpForm`, `AddActivityForm`, `AvailabilityForm`, `ReviewProperty`): replace ad-hoc `flex gap-3` rows with `FormGrid cols={2|3}`; they already use `max-w-lg` — widen to `max-w-3xl` so 3 columns breathe.
- **Mobile-first guarantee:** base `grid-cols-1`, `sm:` → 2, `xl:` → 3. No horizontal scroll; long fields (`textarea`) span full width by default.

### C. Shared conventions (so it looks like one system)
- All admin collections use the **same tab + row + collapsible** pattern (Properties is the template).
- All React forms use **`FormGrid` + `FormField`** (FormField already exists; extend it).
- Respect existing design tokens: teal accent, 8–12px radii, ~42px control height, mobile-first (from DESIGN.md + memory). No Inter (already non-Inter in this repo's convention).

---

## Phased implementation

### Phase 1 — Foundation for React forms
- Create `src/components/FormGrid.tsx`.
- Extend `src/components/FormField.tsx` with `span` prop + full-width default for textarea.
- Verify: `npx tsc --noEmit` clean; lint clean.

### Phase 2 — Migrate React forms to FormGrid
Batch-update each form to wrap fields in `<FormGrid cols={…}>`:
- `src/app/(frontend)/login`, `register`, `forgot-password`, `reset-password`, `verify-email`
- `src/components/EnquiryForm.tsx`, `ViewingRequestForm.tsx`, `SaveSearchForm.tsx`, `ReviewProperty.tsx`, `ProfileForm.tsx`
- `src/components/agent/FollowUpForm.tsx`, `AddActivityForm.tsx`, `AvailabilityForm.tsx`
- `src/app/(frontend)/become-an-agent/page.tsx` (the 3-column hero case)
Verify each renders 1→2→3 cols responsively (resize check in `npm run dev`).

### Phase 3 — Admin collections: medium ones (tabs + rows + 3-col)
Apply `tabs`+`row`+`width:'33%'` to collections with ≥ ~10 fields:
- `Users.ts` (Profile / Role & Status / Preferences / Internal-MFA), `Projects.ts`, `AgentApplications.ts`, `Enquiries.ts` (Details / Property & Assignment / Status / Internal), `SavedSearches.ts`, `ViewingRequests.ts`, `Locations.ts`, `AgentAvailability.ts`, `FollowUps.ts`, `LeadActivities.ts`, `AuditLogs.ts`, `PropertyCustomFields.ts`, `Agents.ts`, `DocumentTypes.ts`, `Media.ts`.
Verify `tsc`/`lint`/`build`.

### Phase 4 — Admin collections: small ones (2/3-col rows, no tabs)
- `Developers.ts`, `Utilities.ts`, `Amenities.ts`, `Features.ts`, `PropertySubtypes.ts`, `PropertyTypes.ts`, `AmenityCategories.ts`, `FeatureCategories.ts`, `FeatureFlags.ts` → `row` 2/3-col layout, no tabs (too small to tab).
Verify `tsc`/`lint`/`build`.

### Phase 5 — Polish & a11y
- Confirm every required field stays above the fold / in the first tab for each collection.
- Mobile check: admin tabs still usable; React forms collapse to 1 column with no overflow.
- Final `npm run build` + `npm run lint` + `npx tsc --noEmit` green; spot-create a record in the heaviest collections (Users, Enquiries) to confirm saved data shape unchanged (flat keys).

---

## Files touched
| File | Change |
|------|--------|
| `src/components/FormGrid.tsx` | NEW — responsive grid wrapper (1/2/3 cols). |
| `src/components/FormField.tsx` | Add `span` prop; full-width default for textarea. |
| `src/components/EnquiryForm.tsx`, `ViewingRequestForm.tsx`, `SaveSearchForm.tsx`, `ReviewProperty.tsx`, `ProfileForm.tsx` | Wrap in `FormGrid`. |
| `src/components/agent/FollowUpForm.tsx`, `AddActivityForm.tsx`, `AvailabilityForm.tsx` | Wrap in `FormGrid` (replace ad-hoc flex rows). |
| `src/app/(frontend)/login/page.tsx`, `register/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`, `verify-email/page.tsx` | Wrap in `FormGrid`. |
| `src/app/(frontend)/become-an-agent/page.tsx` | `FormGrid cols={3}` with spans. |
| `src/collections/*.ts` (26 files, excl. Properties) | `tabs`/`row`/`width:'33%'`/`collapsible`; preserve config + hooks. |

## Verification (real, not claimed)
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → clean (pre-existing `any` warnings in tests excluded).
- `npm run build` → Payload + Next build succeeds for every touched collection/form.
- `npm run dev` → `/admin` each collection shows tabbed + 2/3-col layout; resize a React form from mobile→desktop and confirm 1→2→3 columns with no horizontal scroll.
- Create/save a record in `Users` + `Enquiries` and confirm the stored document keeps flat field keys (no `row`/`tabs` wrapper in data).

## Out of scope
- Changing validation rules, field names, schemas, or API routes.
- A custom React wizard for admin (tabs already provide the "step" UX).
- Customer-facing public property-submit flow (none exists today).
