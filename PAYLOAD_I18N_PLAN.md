# Payload CMS Admin Arabic Translation Plan

## Goal
Consolidate all Payload admin translations into flat-key JSON files, update Payload config to pass them to i18n, fix sidebar menu translation issue.

---

## Final Structure

```
messages/                      ← Frontend (untouched)
  en.json
  ar.json

src/i18n/                      ← Payload CMS
  collections.en.json          ← 30 collections + 2 globals (flat keys)
  collections.ar.json          ← Arabic
  messages.en.json             ← Auth + notifications + RBAC + all runtime
  messages.ar.json             ← Arabic
  index.ts                     ← Merges + exports `collections` + `payloadI18n`
  payload/                     ← REMOVE entire folder (old structure)
```

---

## Flat Key Format

```json
// collections.en.json
{
  "collections.property-types.labels.singular": "Property Type",
  "collections.property-types.labels.plural": "Property Types",
  "collections.property-types.group": "Catalog & Taxonomies",
  "collections.property-types.fields.name": "Name",
  ...
  "collections.users.fields.role": "Primary role"
}

// messages.en.json
{
  "auth.accountPending": "Your account is awaiting approval...",
  "auth.accountInactive": "Your account is not active...",
  "auth.agentRoleRequired": "The linked user account must have the Agent role...",
  "notification.agentApprovedTitle": "Your agent application was approved",
  "notification.agentApprovedBody": "Welcome to the agent network!...",
  "notification.agentRejectedTitle": "Your agent application was not approved",
  "notification.agentRejectedBody": "Unfortunately your application did not meet...",
  "notification.agentRejectedReason": "Reason: {{reason}}"
}
```

---

## Files to Create (6)

| File | Approx. Keys |
|------|--------------|
| `src/i18n/collections.en.json` | ~500 (30 collections + 2 globals) |
| `src/i18n/collections.ar.json` | ~500 |
| `src/i18n/messages.en.json` | ~50 (auth + notifications + RBAC + hooks) |
| `src/i18n/messages.ar.json` | ~50 |
| `src/i18n/index.ts` | Merge logic + typed exports |

---

## Files to Update (33)

| File | Change |
|------|--------|
| `payload.config.ts` | Import `payloadI18n`, spread into `supportedLanguages` |
| 30 collection files | Import path: `@/i18n/payload/collection-labels` → `@/i18n` |
| `src/collections/Users.ts` | Use `payloadI18n` for messages |
| `src/collections/Agents.ts` | Use `payloadI18n` |
| `src/collections/AgentApplications.ts` | Use `payloadI18n` |

---

## Files to Delete (7)

```
src/i18n/payload/en.ts
src/i18n/payload/ar.ts
src/i18n/payload/collection-labels.en.json
src/i18n/payload/collection-labels.ar.json
src/i18n/payload/collection-labels.ts
src/i18n/payload/          (entire folder)
src/i18n/messages.ts
```

---

## Why Sidebar Menus Will Work

Payload resolves admin groups via i18n using **flat dot-path keys**:
```
t('collections.property-types.group') → "Catalog & Taxonomies" (en)
t('collections.property-types.group') → "الكتالوج والتصنيفات" (ar)
```

The new `collections.en.json` / `messages.en.json` are **spread directly into Payload's i18n translations object** in `payload.config.ts`.

---

## Execution Order

1. Extract all strings from existing files (RBAC, collection-labels, messages.ts, hooks)
2. Write 4 JSON files with flat dot-path keys
3. Create `src/i18n/index.ts` with merge + typed exports
4. Update `payload.config.ts`
5. Update 30+ collection imports
6. Update 3 runtime files
7. Delete 7 old files
8. `npx tsc --noEmit` → verify clean