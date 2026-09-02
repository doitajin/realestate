# Payload CMS Arabic i18n — Implementation Plan

## Scope
Payload admin only. The frontend `messages/` folder is out of scope.

## Current state
- `src/i18n/collections.en.json` — exists, flat dot-path keys for 28 collections + 2 globals
- `src/i18n/collections.ar.json` — missing
- `src/i18n/messages.ts` — exists, nested `{ en, ar }` objects + `t()`/`tReplace()` helpers
- `src/i18n/payload/en.ts`, `src/i18n/payload/ar.ts` — RBAC + nested collection translations
- `src/i18n/payload/collection-labels.ts` + 2 JSONs — transforms flat → nested `{ en, ar }` objects
- 28 collections import `collections` from `@/i18n/payload/collection-labels`
- `Users`, `Agents`, `AgentApplications` import from `@/i18n/messages`
- `payload.config.ts` imports `rbacEn`/`rbacAr` and spreads into `supportedLanguages`

## Target state
- `src/i18n/collections.en.json` — keep as-is
- `src/i18n/collections.ar.json` — create with Arabic translations
- `src/i18n/messages.en.json` — flat keys for auth + notifications + RBAC runtime
- `src/i18n/messages.ar.json` — Arabic
- `src/i18n/index.ts` — loads JSONs, exports typed `collections` + `payloadI18n` + helpers
- Delete `src/i18n/payload/` folder and `src/i18n/messages.ts`

## Steps

### 1. Create `src/i18n/collections.ar.json`
Translate every key in `collections.en.json` to Arabic. Mirror the exact key structure.

### 2. Create `src/i18n/messages.en.json`
Flatten these sources into flat dot-path keys:
- `src/i18n/messages.ts` `authMessages` → `auth.*`
- `src/i18n/messages.ts` `notificationMessages` → `notification.*`
- `src/i18n/payload/en.ts` `components.rolePermissionMatrix.*` → `rbac.*`
- `src/i18n/payload/en.ts` `collections.{roles,permissions,permissionActions,permissionFeatures,auditLogs,featureFlags}.*` → `rbac.collections.*`

### 3. Create `src/i18n/messages.ar.json`
Arabic translations for every key in `messages.en.json`.

### 4. Create `src/i18n/index.ts`
```ts
import enCollections from './collections.en.json'
import arCollections from './collections.ar.json'
import enMessages from './messages.en.json'
import arMessages from './messages.ar.json'

export { enCollections, arCollections, enMessages, arMessages }

// Re-export typed nested collections object so existing import style works
export const collections = buildCollections(enCollections, arCollections)

export function buildCollections(en: Record<string, string>, ar: Record<string, string>) {
  // unflatten → { [slug]: { labels: { singular: { en, ar }, plural: { en, ar } }, group: { en, ar }, fields: { [field]: { en, ar } } } }
}

export const payloadI18n = { en: { ...enCollections, ...enMessages }, ar: { ...arCollections, ...arMessages } }

export function t(key: string, lang: 'en' | 'ar' = 'en'): string {
  return payloadI18n[lang][key] ?? key
}

export function tReplace(str: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((acc, [k, v]) => acc.replace(new RegExp(`{{${k}}}`, 'g'), v), str)
}
```

### 5. Update `src/payload.config.ts`
Replace:
```ts
import { en as rbacEn } from './i18n/payload/en'
import { ar as rbacAr } from './i18n/payload/ar'
```
With:
```ts
import { payloadI18n } from '@/i18n'
```
And in `supportedLanguages`:
```ts
en: {
  dateFNSKey: payloadEn.dateFNSKey,
  translations: { ...payloadEn.translations, ...payloadI18n.en },
},
ar: {
  dateFNSKey: payloadAr.dateFNSKey,
  translations: { ...payloadAr.translations, ...payloadI18n.ar },
},
```

### 6. Update 28 collections
Change import:
```ts
import { collections as labels } from '@/i18n/payload/collection-labels'
```
To:
```ts
import { collections as labels } from '@/i18n'
```

### 7. Update `Users.ts`, `Agents.ts`, `AgentApplications.ts`
Replace:
```ts
import { authMessages, tReplace } from '@/i18n/messages'
```
With:
```ts
import { t, tReplace } from '@/i18n'
```
And replace `authMessages['en'][key]` with `t(key, 'en')`.

### 8. Delete old files
- `src/i18n/payload/en.ts`
- `src/i18n/payload/ar.ts`
- `src/i18n/payload/collection-labels.ts`
- `src/i18n/payload/collection-labels.en.json`
- `src/i18n/payload/collection-labels.json`
- `src/i18n/payload/collection-labels.ar.json`
- `src/i18n/payload/` (entire folder)
- `src/i18n/messages.ts`

## Risks / assumptions
1. **Flat keys in Payload translations**: The plan assumes Payload's admin `t()` resolves flat dot-path keys from `supportedLanguages.translations`. Payload's built-in translations are nested objects. If Payload only resolves nested paths, flat keys must be unflattened before spreading. The `index.ts` helper should unflatten to be safe.
2. **`collections.en.json` completeness**: Currently covers 28 collections + 2 globals. Any new collection added later must be added to the flat JSON.
3. **`t()`/`tReplace()` callers**: Verify no other files import from `@/i18n/messages` besides the 3 identified.

## Validation
- `npx tsc --noEmit` passes
- Admin sidebar group labels show Arabic when locale is `ar`
- Auth + notification emails render Arabic correctly
