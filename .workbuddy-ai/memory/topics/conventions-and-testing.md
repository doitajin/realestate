# Conventions, i18n and testing

## Validation & i18n
- Validation is JS-driven (`noValidate` + `useInlineForm` + Zod, `src/lib/schemas.ts`). Every schema is a `make*(t)` factory; the exported constant is the English default.
- `src/lib/validation.ts` holds no message literals — it resolves through the injected `ValidationT`, defaulting to `enValidationMessages` (which reads `src/i18n/validation.en.json`).
- **`scripts/verify-admin-i18n-keys.cjs` is blind to a `t` *parameter*** — it only recognises `useTranslations`/`getTranslations` bindings. So `validation.ts` / `schemas.ts` keys are covered by `tests/int/validation.int.spec.ts` instead (en/ar parity, slice equality, source-extracted key coverage, Arabic output per primitive).
- Enums (`viewType`, `orientation`, `constructionStatus`, `projectType`, `ownershipType`, `pricePeriod`, `listingCategory`) are locale-independent slugs — use `enumLabel()`/`enumLabels()`.
- `messages/*.json`: `’` not ASCII `'` (MessageFormat), LF; `src/i18n/collections.*.json` + `scripts/*.ts` CRLF. `messages/{en,ar}.json` is what next-intl loads; `src/i18n/messages.*.json` is legacy.

## The English-default assumption (two live Arabic gaps)
The forms' Arabic is fine — next-intl delivers `messages/ar.json` as RSC data and every form passes `tValidation` into its schema factory. `src/i18n/validation.en.json` exists only as the non-React default (server routes + tests); Arabic needs no slice, and adding `validation.ar.json` would be a second copy that drifts. The real gaps are elsewhere:

1. **Routes returning user-facing prose.** The convention `setError(data.error ?? t('errorBody'))` makes the server's string *preferred* and the localised message only the fallback — so a server-rendered English sentence always wins and renders verbatim on `/ar`. `src/lib/apiErrors.ts` holds the code vocabulary; both `api/register` and `api/agent-applications/register` now return `{ field, code }` with **no prose**, and the clients localise (`validation.emailTaken` for the reachable 409). Guarded by `tests/unit/apiErrorCodes.test.ts`.
   **Still leaking (~28 sites):** `AddActivityForm`, `AvailabilityForm`, `FollowUpItem`, `LeadAssignSelect`, `LeadStatusSelect`, `SubmitPropertyButton`, `GlobalChatWidget`, `DataRightsCard`, `ListingAssistant`, `ProfileForm`, `MfaClient`, `EnquiryForm`, `ReviewProperty`, `SaveSearchForm`, `SaveSearchModal`, `ViewingRequestForm`, `PropertyPreferencesForm`, `verify-email`, `forgot-password`, `reset-password`.
2. **`preferredLanguage: 'en'` hardcoded.** It decides the language of every email and notification the account receives (`collections/Users.ts:40,69,375`, `Agents.ts:31`), so an Arabic applicant on `/ar` got English mail. Take it from the request locale — the client sends `locale` from `useLocale()`.

Related trap: a client reading `data?.message` while the route returns `{ field, error }` silently falls back to the localised generic — it *looks* localised, and hides the field-specific message. Match the payload shape.
- Admin labels wire at config time (`labels['<slug>'].fields.<name>` / `.descriptions.<path>` / `.options['<f>']['<v>']` / `.tabs.<key>`); a missing entry is `undefined`, not an error. Custom keys never reach the browser → `ADMIN_LABELS` + `useAdminT()`.

## Verifying UI additions
- **Adding markup that uses a class name does not mean the class exists.** After a rewrite that removed the only user of `.btn`/`.hero-cta`, the rules were deleted; new buttons rendered as bare inline anchors (21 px, no padding) while structure/toggle checks still passed. Measure `getBoundingClientRect()` per element when verifying a UI addition.
- **daisyUI 5**: `select-error`/`input-error`/`textarea-error` exist. `select-bordered`/`input-bordered` are daisyUI-4 no-ops used codebase-wide — pre-existing, harmless.
- CSS lands in `.next/dev/static/chunks/`, not `.next/static/css/` — grepping the wrong dir invents a "missing class".

## Browser / E2E
- **Playwright: wait for hydration before clicking a form** — `waitForFunction(() => { const f = document.querySelector('form'); return f && Object.keys(f).some(k => k.startsWith('__react')) })`. Clicking too early triggers a native GET submit, which puts form fields (incl. passwords) in the URL and looks exactly like a security vulnerability. It is a timing signature, not a bug.
- Browser tests must run over `file://` here — `localhost`/`127.0.0.1` is blocked in the sandbox (502).

## Open defects
- **`/en/dashboard/agent` renders "Something went wrong" for a Super Admin** (found on the production demo 2026-09-23); `/en/dashboard/agent/leads` works. The agent overview page probably assumes `role === 'agent'` and dereferences null. Not yet reproduced locally.
- Icon set has an invalid SVG arc: console error `<path> attribute d: Expected arc flag ('0' or '1')` — path ends `… 7 10 7a9 0 0 0 3.4-.66`.
