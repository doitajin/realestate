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
- **Never hardcode `preferredLanguage: 'en'`** — that field decides the language of every email and notification the account receives (`collections/Users.ts`, `Agents.ts`). Take it from the request locale.
- `dateStringSchema` (past allowed) vs `futureDateSchema` (future only) is deliberate: a customer booking cannot be historical, a back-filled agent follow-up can.

## Gates
`npm run typecheck` · `npm run test:unit` (159 tests / 11 files) · `audit-frontend-hardcoded` · `audit-localized-flags` · `verify-admin-i18n-keys` · `verify-collection-labels` · `verify-ai-key-invariants` · `verify-localized-integrity --fix` · `verify-notifications` + `verify-detail-render` (need a dev server) · `verify-locale-parity` (reads CMS content; FAILs on 18 pre-existing Arabic-incomplete paths).
`npm run test:int` **cannot run here** — jsdom needs the absent `undici` (`topics/next16-loading-and-build.md`).

## Demo
`https://realestate.gazellespc.com` (root 307 → `/en`). Credentials in `docs/platform-overview.html`. The demo login is a **Super Admin**: reaches `/dashboard/admin*`, not the customer dashboard (by design), and the agent overview currently errors.
