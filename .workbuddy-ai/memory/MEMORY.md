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

- Dev server runs on **localhost:3001** — reachable as `localhost`, NOT as
  `127.0.0.1` (returns 000). Port 3000 answers 502 (dead proxy); 4000 is a
  production `next start`. `next dev` refuses to start while 3001 is up.
- `npm run build` takes ~5–6 min and writes to `.next/`, which a running
  `next start` reads — do not rebuild while the prod server is serving.
- A killed build leaves `.next/lock`; delete it before retrying.
- `npx tsc --noEmit` is the fast correctness gate. Playwright probes must wait for
  hydration (poll `__reactProps$` / `__reactFiber$`) or the first click is a no-op.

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
- Verify work with: `npx tsc --noEmit`, `npx eslint <changed files>`, and
  `npx vitest run --config ./vitest.unit.config.mts`.
