# Project memory — realestate (Payload 3 + Next 16)

Curated, durable notes. Daily logs live alongside this file as `YYYY-MM-DD.md`.

## Hard rules

- **Do NOT run any `git` command unless the user explicitly asks.** The user
  demanded this after an unrequested `git stash`, and a later request to *fix*
  git was honoured. Verify work by reading files (`Read` / `Grep`) or running the
  test suite — never `git status/diff` for verification on your own initiative.
- Do not delete or reorganise anything under `.workbuddy-ai/`.

## If `.git` breaks again (happened 3× — same signature)

`fatal: not a git repository` while `.git/` exists ⇒ **do not assume the repo is
gone.** Check `.git/refs/` and `.git/objects/pack/`:
- `refs/` missing **and** a `pack-*.idx` with no matching `.pack` is the smoking
  gun. All history objects are gone; re-fetch from origin.

Repair (working tree is never at risk — `rm -rf .git` does not touch it):
1. Get the origin URL from `.git/config` → `https://github.com/doitajin/realestate.git`
2. `rm -rf .git && git init && git symbolic-ref HEAD refs/heads/master`
   then `git remote add origin <url>`
3. `git fetch origin '+refs/heads/*:refs/remotes/origin/*'`
4. `git update-ref refs/heads/master <tip>` then `git reset --mixed`
5. **Loose refs under `.git/refs/remotes/` do not persist on this box.** Write
   `.git/packed-refs` by hand instead (header `# pack-refs with: peeled
   fully-peeled sorted`, then `<sha> refs/heads/master` and
   `<sha> refs/remotes/origin/master`), then set `branch.master.remote` /
   `branch.master.merge`.
6. Verify with `git fsck` (must be silent) and `git status -sb` (must show
   `## master...origin/master`).
7. **Before re-cloning metadata, check whether the local tip is ahead of the
   remote.** If it is, that commit's objects are gone but its *content* survives
   in the working tree, so it reappears as uncommitted changes — nothing is lost.

## Environment gotchas (this machine)

- `npm run dev` serves on **localhost:3000** (Next 16 + Turbopack, `X-Powered-By:
  Next.js, Payload`). Reachable as `localhost`. (An older note claimed 3001 / a
  dead proxy on 3000 — re-verified 2026-09-14: 3000 is the live dev server.)
- **This box exports `HTTP_PROXY`/`HTTPS_PROXY` (`http://127.0.0.1:49729`), a
  transparent proxy.** It rewrites localhost responses and injects a
  `Refresh: 0;url=…` header, which turns `GET /` → 307 `/en` into an endless
  self-redirect loop. Any tool that honours the proxy (curl, Playwright's
  readiness probe) hangs or loops. **Always bypass it for localhost** —
  `curl --noproxy '*'`, and `playwright.config.ts` now appends localhost to
  `NO_PROXY` at load time. Diagnose with `curl -L -v` and look for
  `Uses proxy env variable`; `hops=50` / `curl: (47)` = the loop.
- Long-running processes do **not** survive a shell call: `nohup … &` and the
  `playwright-cli` browser session both die when the tool call returns. Run a
  whole browser sequence inside a single call, or start servers with the
  background flag.
- `npm run build` takes ~5–6 min and writes to `.next/`, which a running
  `next start` reads — do not rebuild while the prod server is serving.
- A killed build leaves `.next/lock`; delete it before retrying.
- `npx tsc --noEmit` is the fast correctness gate. Playwright probes must wait for
  hydration (poll `__reactProps$` / `__reactFiber$`) or the first click is a no-op.

## Test suites — ⚠️ CURRENTLY ABSENT (re-verified 2026-09-15)

**There is no `tests/` directory in this working tree.** All three test configs
point at it and therefore find nothing:
- `playwright.config.ts` → `testDir: './tests/e2e'`, `globalSetup: './tests/global-setup.ts'`
- `vitest.config.mts` → `include: ['tests/int/**/*.int.spec.ts']`
- `vitest.unit.config.mts` → `tests/unit/**/*.test.ts` + 4 `tests/int/*.spec.ts`

`npx vitest run --config ./vitest.unit.config.mts` prints **"No test files found,
exiting with code 1"** — that is an empty-tree artefact, NOT a config problem.
The specs appear to live in another worktree (`.kilo/worktrees/spiral-table/tests`).

⇒ **The only available gates right now are `npx tsc --noEmit` and
`npx eslint <files>`.** Do not claim a change is "tested" via the suites.

The notes below are retained for when the tests are restored — they were accurate
as of 2026-09-14 and describe non-obvious setup that will be needed again.

### (historical) e2e suite (`npm run test:e2e`) — green as of 2026-09-14

- **Run it via `npm run test:e2e`, never bare `npx playwright test`.** The specs
  import `.json` through `src/i18n/index.ts`, which needs the tsx ESM loader; the
  npm script sets `NODE_OPTIONS=--no-deprecation --import=tsx/esm`. Without it you
  get `needs an import attribute of "type: json"` and **0 tests discovered** — a
  misleading "no tests found", not a real config problem.
- Config: `playwright.config.ts` — `baseURL` from `SERVER_URL`, localhost added to
  `NO_PROXY`, `workers: 1` (Turbopack compiles routes on demand; parallel workers
  request the same cold routes and starve/kill `next dev`), `timeout: 90_000`,
  `webServer.url = ${BASE_URL}/en` (answers 200; `/` only 307s).
- The shared `testUser` (`dev@payloadcms.com` / `test`, super_admin) is seeded in
  `tests/global-setup.ts` and removed in `tests/global-teardown.ts`. **Specs must
  not seed/delete it** — doing so made them order-dependent.
- `tests/helpers/login.ts` exposes `waitForHydration(page, selector)`; use it
  before driving any controlled React form, and assert `toHaveValue` after filling.
- Payload's admin nav pins group headings with `position: sticky`; at short
  viewports the heading covers nav links, so `click()` fails with "intercepted by".
  Use `dispatchEvent('click')` on the link (still runs the Next.js handler).
- Dark-mode tests must drive the app's real mechanism — set `localStorage.theme`
  then reload — not `addInitScript` (it accumulates and races the inline theme
  script). Wait on `<html data-theme="dark">` before measuring the canvas.
- **The dev DB is NOT empty** (re-checked 2026-09-15: `users` = 9, `media` = 103;
  `properties`/`projects`/`developers` were 0 as of 2026-09-14). A bare `tsx`
  script does **not** pick up `.env` — prefix with `set -a && . ./.env && set +a`
  or `payload.count()` throws "missing secret key". `payload.count()` returns
  `totalDocs`, not `totalCount`. The property-detail dark-mode test `test.skip()`s
  until `npm run seed` is run.

## Known pre-existing test failures (NOT caused by new work)

`npx vitest run --config ./vitest.unit.config.mts` reports 4 failures that predate
recent changes and are unrelated:
- `tests/unit/dashboard-pages.test.ts` ×3 (agent calendar Payload query args)
- `tests/unit/schema-escaping.test.ts` ×1 (currency enum missing EUR/XPF/MAD)

## Conventions

- **Frontend form validation is JS-driven.** Every form sets `noValidate` and uses
  `useInlineForm` (`src/lib/useInlineForm.tsx`) + a Zod schema from
  `src/lib/schemas.ts`. Never rely on native `required` / `type="email"` for
  gating: native constraint validation runs before React's `onSubmit` and silently
  swallows the app's styled errors (this was a real bug — see the consent entry in
  `2026-09-13.md`).
- **Validation messages must be localised.** Zod messages are plain strings, so
  schemas take an optional `ValidationT` (`src/lib/validation.ts`) defaulting to
  `enValidationMessages`; forms pass `useTranslations('validation')`. The English
  consts stay exported and are **derived from the factories**
  (`export const registerSchema = makeRegisterSchema()`) because API routes and
  `tests/int/schemas.int.spec.ts` consume them. Never hardcode an English message
  into a new schema — an Arabic page would render English prose.
- Field errors render via the shared `.field-error` class
  (`src/app/(frontend)/[locale]/globals.css`, theme-aware `var(--color-error)`),
  not ad-hoc `label text-error`. Add `role="alert"` + `aria-invalid` +
  `aria-describedby` so the message is announced.
- `src/components/consent/ConsentFields.tsx` is the single PDPL consent block
  (mandatory privacy box + optional share/marketing/AI). Consent must be validated
  *before* any early return so a field error can never mask it.
- i18n: `messages/{en,ar}.json` is what next-intl actually loads;
  `src/i18n/messages.{en,ar}.json` is a legacy secondary copy — keep both in sync.
  Collection labels live in `src/i18n/collections.{en,ar}.json`.
- **Image-only upload fields are guarded on the client.** `filterOptions` on an
  upload field only filters the *"choose from existing" drawer list* — Payload
  derives the file picker's `accept` and the server mime check from the
  **collection's** `upload.mimeTypes` (`image/*`, `application/pdf`, `video/*`),
  so a PDF picked in an image-only field gets stored in Media and is only
  rejected on save by `validateImageOnly`. That gap is now closed by
  `src/components/admin/ImageOnlyUploadField.tsx`, injected automatically into
  **every** upload field whose `validate === validateImageOnly` by
  `applyImageOnlyUploadGuards()` in `src/payload.config.ts` (inside the existing
  `buildConfigWithRbacTweaks` post-processing step — it throws at boot if it
  matches 0 fields). So: **new image-only field = add `filterOptions:
  imageOnlyFilterOptions, validate: validateImageOnly` and the guard follows for
  free.** The same post-sanitize pattern is the place for other cross-cutting
  field config tweaks.
- Wrapping a default Payload field component in a custom `admin.components.Field`
  is safe: `RenderField` renders the custom component *instead of* the built-in
  one and hands it `{ field, path, permissions, readOnly, schemaPath }`. The
  default `UploadField` reads everything else off `props.field`, so forwarding
  those props reproduces the stock UI. `validate` is absent either way, so client
  validation is unchanged. There is no `forceRender` in that path.
- Verify work with: `npx tsc --noEmit` and `npx eslint <changed files>`. For a
  config-wiring change, `npm run generate:importmap` is a good smoke test — it
  boots the real config, so a broken invariant or an unresolvable component path
  fails loudly. (The vitest/playwright suites are currently unavailable — see the
  test-suites section above.)
