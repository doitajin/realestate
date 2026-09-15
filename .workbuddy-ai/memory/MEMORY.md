# Project memory — realestate (Payload 3 + Next 16)

Durable rules only. Narrative, status, inventories and env gotchas → the daily logs
(`YYYY-MM-DD.md`); i18n-audit methodology → the `i18n-coverage-audit` skill.

## Hard rules
- **Never run `git` unless the user explicitly asks** — verify with `tsc`/eslint or by reading files.
- Never delete or reorganise anything under `.workbuddy-ai/`.
- **Never send parallel `Edit` calls to the same file** — they race a stale read and *silently drop* changes. One file at a time, or `Write`.
- **Never leave an English string as a prop default** — it ships English onto `/ar`. Resolve inside the component, or make the prop required.
- **Never put `*/` inside a JSDoc block** — write `admin.* / collections.*`.
- **A gate that passes must be break-tested** by injecting the failure it claims to catch.
- **One bug has many shapes — enumerate them before declaring the class closed.** Hardcoded bilingual copy appeared as `{en, ar}` objects *and* as `req.locale === 'ar' ? '…' : '…'` ternaries; a sweep + proven guard for the first missed four files holding the second.
- **A gate that recognises only some of the ways a thing is written validates only those.** `verify-admin-i18n-keys.cjs` knew `useTranslations('ns')`/`useAdminT()` but not `getTranslations`, so every server component was skipped — 573 of 1208 call sites checked, while printing PASS.
- **Anything that changes *who is signed in* must `hardNavigate()` — never `router.push()` + `router.refresh()`.** The client Router Cache holds prefetched RSC payloads that *carry the header* (the `Header` lives in the layout, and the logo + public nav prefetch on every storefront page), so a soft nav re-renders the previous session; `refresh()` is dispatched while the `push()` is still in flight and invalidates the wrong route. Helpers + full mechanism in `src/lib/sessionNav.ts`. Covered: `LogoutButton`, `login`, `register`, `MfaClient` (already did). Same-user mutations keep `router.refresh()`.
- **A correct server response is not a correct client.** Logout cleared `payload-token` and `/api/users/me` returned `null` while the header still showed the old user — the rendered session came from a client cache. Reproduce auth bugs in a real browser before re-reading server code.

## Database — PUSH-managed dev DB
- Live DB **`realestate_fresh`**. `payload_migrations` holds one `dev`/batch `-1` row: the schema came from drizzle push and **no migration was ever applied**, so `payload migrate` replays all 24 and fails. Apply hand-written SQL via `scripts/apply-locale-migration.ts` (`--target --preflight --verify --dry-run --rollback`). `push` is off unless `PAYLOAD_DB_PUSH=true`. **No `pg_dump`** — that script's JSON snapshot is the backup.
- **`payload migrate:create` is unusable** (diffs the whole DB, blocks on enum prompts) — get the shape from a scratch DB booted with `PAYLOAD_DB_PUSH=true`. New migrations need **no registration** (`readMigrationFiles` skips `index.ts`), but `up`/`down` must be **named exports**.
- **Localizing a field MOVES its column** into `<table>_locales` (`_parent_id` integer for collections/globals, varchar for arrays; locale enum type **`_locales`**) → migration + backfill or the data is orphaned.
- **`localized + required` forces the value into every locale**, so an `ar` write must re-supply it — localizing identity data (`name`, `phone`, URLs) is a trap. **Extending an existing `_locales` table: never synthesise a locale row** (`ADD COLUMN IF NOT EXISTS` guards the column, not the table) — `UPDATE` existing rows and count orphans.

## Gates
`npx tsc --noEmit` (fast) · `npx eslint <files>` (1 pre-existing error, `ProfileForm.tsx:47`) · `scripts/audit-localized-flags.ts [--triage]` (**await the config Promise** or it silently reports "0 findings") · `scripts/verify-admin-i18n-keys.cjs` · `scripts/verify-collection-labels.ts` (PART A accessors, PART D inline `{en,ar}` literals in config source, PART D2 locale-gated string ternaries repo-wide) · `scripts/verify-locale-parity.ts` (data coverage; scope **derived** — 28 collections + 2 globals) · `scripts/verify-detail-render.cjs` (needs `BASE_URL`) · `scripts/audit-frontend-hardcoded.ts` (**frontend** layer: JSX text + user-facing props, `--triage`/`--strict`; audit, not a blocking gate). Add catalogue keys with `scripts/add-message-keys.ts` (frontend, `messages/*.json`) or `scripts/add-admin-labels.ts` (Payload, `src/i18n/collections.*.json`) — never by hand. No `tests/` directory; `docs/i18n-hardcoded-audit.md` is stale (see its banner).

## Conventions
- **Validation is JS-driven**: `noValidate` + `useInlineForm` + Zod (`src/lib/schemas.ts`); never rely on native `required`/`type="email"` — it runs first and swallows the styled errors.
- **Enums** (`viewType`, `orientation`, `constructionStatus`, `projectType`, `ownershipType`, `pricePeriod`, `listingCategory`) are locale-independent slugs — never render one, never `replace(/_/g,' ')`; use `enumLabel()`/`enumLabels()` with the `enums` namespace.
- English copy in `messages/*.json` must avoid ASCII `'` (MessageFormat quoting) — use `’`.
- **Line endings differ per file — sniff, never assume**: `messages/*.json` **LF**; `src/i18n/collections.{en,ar}.json` and `scripts/*.ts` **CRLF**. `messages/{en,ar}.json` is what next-intl loads; `src/i18n/messages.{en,ar}.json` is a flat legacy file for auth/rbac/profile only — **a key added to the legacy file and not to `messages/*.json` renders as a literal dotted key path.** That already happened: the four `profile.budget*` keys lived only in the legacy file (with `{{var}}` syntax, not ICU), so the agent lead detail page printed `profile.budgetRange` instead of the budget. Retiring the duplicate is open work.
- Client components need `useTranslations`; server components `getTranslations`.
- **Admin labels are wired at config time, not via `t()`**: `labels['<slug>'].fields.<name>` / `.descriptions.<path>` / `.options['<field>']['<value>']` / `.tabs.<key>` / `.group` / `.labels.singular|plural`; `unflattenCollections()` makes them `{en,ar}` for `getTranslation()`. **A missing entry is `undefined`, not an error** — Payload auto-labels from the field name, so the gap looks like ordinary English. **`Part A PASS` is NOT coverage.**
- **Where bilingual copy belongs** — never inline in config or as a ternary: admin *labels* → the `collections.*` catalogue via `labels[...]`; admin *client* chrome → `ADMIN_LABELS` / `INSIGHT_LABELS` (Payload strips custom keys client-side); server-side *validation* messages → `pickLocalized()` (`src/i18n/localized.ts`) + a local table, e.g. `UPLOAD_MESSAGES` in `src/lib/uploadConstraints.ts`; frontend → `useTranslations`/`getTranslations`.
- **Image-only uploads**: `imageOnlyFilterOptions` + `validateImageOnly`; `applyImageOnlyUploadGuards()` (`src/payload.config.ts`) throws at boot if it matches 0 fields — that post-sanitize step is the hook for cross-cutting field tweaks.

## Payload admin i18n traps
- **Custom keys never reach the browser** (`context: 'client'` filters against Payload's own whitelist), so admin **client** components carry their own table: `ADMIN_LABELS` + `useAdminT()` (`src/lib/adminI18n.ts`), same as `INSIGHT_LABELS` (`src/lib/admin/insights.ts`) — two parallel mechanisms, consolidation is open cleanup.
- Payload `t()` splits on **`:`** (not `.`), interpolates **`{{var}}`** (not ICU), plurals via `_zero`/`_one`.
- **`getTranslation(label, i18n)` takes the i18n OBJECT, not a language string** — passing `'ar'` returns English. An `{en,ar}` label needs **no** i18n-table entry.
- **Label coverage: 0 actionable gaps, 675 accepted** — 652 = the `site-settings` currency picker (a data catalogue in `src/data/currencies.ts`), 7 = third-party `plugin-ai-instructions`; both **never translate**; in `ACCEPTED_SCOPES`/`ACCEPTED_PATH` — **never widen without the owner's decision**. The `undefined` check does NOT work (sanitisation humanises a plain string before the config is readable); the real signal is **a label that is a plain `string` rather than an `{en, ar}` object**.
