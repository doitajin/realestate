# Fix: "Objects are not valid as a React child (found: object with keys {en, ar})"

## Root Cause

Payload CMS stores localized fields as `{ en: string, ar: string }` objects when queries run without an explicit `locale`. When these objects are rendered directly in JSX, React throws the reported error.

The primary trigger is `src/app/(dashboard)/[locale]/dashboard/agent/leads/[id]/page.tsx`, where four `payload.find()` calls query collections (`enquiries`, `lead-activities`, `follow-ups`, `viewing-requests`) **without `locale`**. With `depth: 1–2`, nested relationships (`property`, `customer`) are also fetched without locale. Localized fields like `guestName`, `message`, `summary`, `title`, and `name` are then rendered directly in JSX.

## Changes

### 1. `src/app/(dashboard)/[locale]/dashboard/agent/leads/[id]/page.tsx`

**Add `locale` to all four `payload.find()` calls:**

- `getLead()` (line 32-39): add `locale: locale as any`
- `lead-activities` query (line 73-81): add `locale: locale as any`
- `follow-ups` query (line 83-92): add `locale: locale as any`
- `viewing-requests` query (line 93-102): add `locale: locale as any`

**Wrap rendered localized fields with `pickLocalized()`:**

Import `pickLocalized` from `@/i18n/localized` and apply it to:
- Line 132: `customer?.name` and `lead.guestName`
- Line 135: `customer?.email` and `lead.guestEmail`
- Line 136: `customer?.phone` and `lead.guestPhone`
- Line 141: `lead.property?.title` (remove hardcoded `.en`)
- Line 146: `lead.message`
- Line 149: `lead.internalNotes`
- Line 167: `a.summary`
- Line 192: `f.title`
- Line 216: `v.customer?.name`

### 2. `src/app/(dashboard)/[locale]/dashboard/admin/page.tsx`

**Add `locale` to queries:**

- `users` query (line 96-103): add `locale: locale as any`
- `audit-logs` query (line 108-116): add `locale: locale as any`

**Wrap rendered localized fields:**

- Line 348: `u.name` → `pickLocalized(u.name, locale)`
- Line 416: `a.actor?.name` → `pickLocalized(a.actor?.name, locale)`
- Line 441: `e.actor?.name` → `pickLocalized(e.actor?.name, locale)`
- Line 311 (ExportBar): `a.actor?.name` → `pickLocalized(a.actor?.name, locale)`
- Line 192 (ExportBar): `u.name` → `pickLocalized(u.name, locale)`

## Validation

1. Run `npx next build` to confirm no type errors.
2. Visit `/dashboard/agent/leads/[id]` in the browser with both `en` and `ar` locales and confirm no React child error.
3. Visit `/dashboard/admin` with `ar` locale and confirm user names render correctly.
4. Run `npm run lint`.
