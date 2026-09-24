# Project memory — realestate (Payload 3.88 + Next 16 + Postgres)

Long-form reference → `.workbuddy-ai/memory/topics/*.md` (read on demand):
`next16-loading-and-build` · `payload-and-db` · `conventions-and-testing` · `deck-building`.
Narrative → daily logs; i18n audit method → `i18n-coverage-audit` skill.

## Hard rules
- Never run `git` unless asked; never delete/reorganise `.workbuddy-ai/`.
- Never parallel-`Edit` one file (stale-read race) — sequential, or `Write`.
- No English string as a prop default. No `*/` inside a JSDoc block.
- **A PASS is not coverage** — break-test every gate that passes. **One bug has many shapes** — enumerate before closing the class.
- A display filter is not an access boundary — check the *field*'s `access`.
- A `json` field enforces nothing inside itself — use `beforeValidate`.
- A secret is correct only if you can name its single decrypt site (`src/lib/ai/crypto.ts`).
- Anything changing *who is signed in* → `hardNavigate()` (`src/lib/sessionNav.ts`), never `router.push()`+`refresh()`.
- A count is not a sequence — `generateReference(prefix, count+1)` re-issues taken numbers after any gap → 500 on the public lead form. Use `nextReferenceSequence()` (`lib/format.ts`).
- A unit test can encode the bug — grep tests for the old contract when you change one.
- **`z.string().min(1, msg)` localises only the empty case** — an absent/non-string value falls through to Zod's English `Invalid input: expected string…`. Use `requiredField(label, t)` (`src/lib/validation.ts`).
- **`useInlineForm.revalidate(name)` reads the render closure — the *previous* keystroke when called from a change handler.** The message then lags one character, and a `maxLength` error survives its own fix. Pass the next values: `revalidate(name, next)`. `validateValues()` is that precedence rule; `tests/unit/useInlineForm.test.ts` pins it. **~14 other forms still use the lagging form** (self-heals on blur) — see `conventions-and-testing`.
- **A field the form collects but the schema lacks can never show an error** — `revalidate(name)` only reports issues whose `path[0]` is that name. Pin the two key sets (alignment guard, `tests/int/schemas.int.spec.ts`).
- **`messages/{en,ar}.json` are edited through `scripts/add-message-keys.ts`**, never by hand — it refuses a key that exists with a *different* value, so changing one means editing both JSON files **and** `ADDITIONS`. It generates nothing else: the old `src/i18n/validation.en.json` slice is gone.
- **There is no English validation default, and no per-locale file under `src/i18n/`.** `t` is a **required** parameter on every `make*(t)` factory and helper — omitting it is a compile error (`TS2554`), not silent English on `/ar`. Copy lives only in `messages/{en,ar}.json`; tests build English via `tests/int/helpers/enValidation.ts`. Never reintroduce a default or a slice.
- **The API returns codes, never user-facing prose.** The app's convention is `setError(data.error ?? t('errorBody'))` — the server's string is *preferred*, so an English sentence **wins** over the localised fallback and renders verbatim on `/ar`. Emit `API_ERRORS.*` (`src/lib/apiErrors.ts`), localise in the client. **~28 client sites still render `data.error` directly** — see `conventions-and-testing`.
- **A server-side `Validate` message cannot live in the label catalogue.** `applyCatalogLabels()` (`payload.config.ts`) applies catalogue entries *only* to `field.label` and `admin.description`, so a `{en, ar}` map for a validation error is invisible to it; and an inline `{en, ar}` literal in `src/collections/**` or `src/globals/**` is rejected by `verify-collection-labels` PART D. Put the copy in a `src/lib/*` module and read it via `pickLocalized()` — precedent `UPLOAD_MESSAGES` (`src/lib/uploadConstraints.ts`), then `PAGE_SEO_MESSAGES` (`src/lib/pageSeoValidation.ts`). The gate only scans `src/collections` + `src/globals`, so `src/lib` is the sanctioned home.
- **Never hardcode `preferredLanguage: 'en'`** — that field decides the language of every email and notification the account receives (`collections/Users.ts`, `Agents.ts`). Take it from the request locale.
- `dateStringSchema` (past allowed) vs `futureDateSchema` (future only) is deliberate: a customer booking cannot be historical, a back-filled agent follow-up can.
- **A hook that writes the user row on the login path MUST forward `req`.** Payload's login runs in a transaction and `addSessionToUser` locks that row before `beforeLogin`/`afterLogin` fire, so a write on its own connection self-deadlocks — no timeout, the login request hangs forever and nobody can sign in. Symptom: one backend `idle in transaction` (last query = the `users_sessions` insert) plus another `active` on `Lock`/`transactionid` in `pg_stat_activity`. Method: `payload-auth-hook-row-lock` skill.
- **`users.lastLoginAt` was written by nothing at all** (0/26 rows) — the Security & Audit Center's "Last login" showed "—" for every account, including the signed-in super admin. Now stamped on every credential login by `stampLastLoginAt` (`src/hooks/userLogin.hooks.ts`); pre-existing rows were backfilled from `max(users_sessions.created_at)` by `scripts/backfill-last-login.ts` (`--apply`; dry-run by default).
- **Splitting a large Payload config is a *pure move* — prove it byte-identical.** Snapshot `src/payload-types.ts` + `src/payload-generated-schema.ts` to `/tmp`, regenerate after (`npm run generate:types`; `payload generate:db-schema`), then `diff` — **not** `git`. Acceptance test is two zero-byte diffs. `payload.config.ts` needs **no** change: `'./collections/Properties'` / `'./globals/SiteSettings'` already resolve to the new folder's `index.ts`. Extract with `sed -n 'a,b p' | sed 's/^        //'` so the move is deterministic, never retyped — and **do not start an extraction range on the tab's own opening `{` line**, or you emit `= { {`.
- **`src/payload-types.ts` is not splittable** — one `outputFile` plus module augmentation, regenerated wholesale by `npm run generate:types`. It is committed (not gitignored), so splitting it would add diff churn to every schema change for no gain: only 2 direct importers. Same for `src/payload-generated-schema.ts` (gitignored, 5935 lines). These are the **only** files in `src/` over 800 lines — every hand-written file is now under it.

## Gates
`npm run typecheck` · `npm run test:unit` (172 tests / 13 files) · `audit-frontend-hardcoded` · `audit-localized-flags` · `verify-admin-i18n-keys` · `verify-collection-labels` · `verify-ai-key-invariants` · `verify-localized-integrity --fix` · `verify-notifications` + `verify-detail-render` (need a dev server) · `verify-locale-parity` (reads CMS content; FAILs on **4** paths — was 18, see `09-known-gaps.md` §5. The remaining 4 are **data-quality** gaps, not translations: `media.alt`/`caption` are filename placeholders, `users.name`/`agent-applications.fullName` are test fixtures).

**Arabic content lives in `scripts/seed-arabic.ts`** (idempotent, additive — writes `ar` rows only, never touches `en`). Extend it; never patch the DB by hand or the fix evaporates on the next seed.

**`localized: true` on a locale-independent field is a modelling error, not a content gap.** `phone` ×3, `developers.website` and `enquiries.message` were un-localized by migration `20260924_140000`, applied via `scripts/apply-locale-migration.ts --target unlocalize-identity`. A phone/URL reads the same in every language; `message` is customer-authored free text, and localizing it broke the **default** locale (an Arabic submission left the `en` row empty). `audit-localized-flags.ts` already classified phone/URL as identifiers — the two gates disagreed until the config was corrected. A person's *name* is different: it stays localized and gets the Arabic form.

**The DB is remote Aiven, not local docker** (`DATABASE_URL` in `.env` — note the var is `DATABASE_URL`, not `DATABASE_URI`). `pg_dump` and `docker` are both absent here, so `scripts/backup-db.sh` cannot run; `apply-locale-migration.ts` snapshots affected tables to `.workbuddy-ai/backups/<timestamp>/` as JSON, and that is the rollback artefact. A `.env` DOES exist — `Glob` for `.env*` silently skips it, so verify with `ls`.
`npm run test:int` **cannot run here** — jsdom needs the absent `undici` (`topics/next16-loading-and-build.md`).

## Demo
`https://realestate.gazellespc.com` (root 307 → `/en`). Credentials in `docs/platform-overview.html`. The demo login is a **Super Admin**: reaches `/dashboard/admin*`, not the customer dashboard (by design), and the agent overview currently errors.
