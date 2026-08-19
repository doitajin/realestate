# Phased Plan — Zod Validation for Frontend Forms (Customer + Agent)

**Status:** Plan only. Do not implement until instructed.
**Scope:** Add Zod (v4, already in `dependencies`) client-side validation to every frontend form in the customer and agent flows, with inline per-field error messages and UX-safe submit gating.

---

## Context

- `zod@^4.4.3` is already installed but **no form uses it**. Every form today relies on HTML `required`/`minLength` plus server-only error text. Users get no inline, field-level feedback before submit.
- Goal: replace ad-hoc client checks with shared Zod schemas so validation rules live in one place, and fields show errors as the user types/blurs (user-friendly, accessible).
- **Scope = customer + agent frontend forms.** Internal Payload admin (`/admin`) is excluded (Payload handles its own validation). API routes keep their existing server-side checks — we are NOT removing them; Zod on the client is a UX layer, defense-in-depth stays on the server.

### Form inventory (what gets Zod)

| # | Form | File | Endpoint | Notes |
|---|------|------|----------|-------|
| 1 | Register | `src/app/(frontend)/register/page.tsx` | `/api/register` | name, email, phone(opt), password≥8 |
| 2 | Login | `src/app/(frontend)/login/page.tsx` | `/api/users/login` | email, password |
| 3 | Forgot password | `src/app/(frontend)/forgot-password/page.tsx` | `/api/users/forgot-password` | email |
| 4 | Reset password | `src/app/(frontend)/reset-password/page.tsx` | `/api/users/reset-password` | token, password≥8, confirm match |
| 5 | Profile | `src/components/ProfileForm.tsx` | `/api/profile` | name, phone, language, buy/rent, budgetMin/Max (min≤max), locations, password(opt ≥8) |
| 6 | Enquiry | `src/components/EnquiryForm.tsx` | `/api/enquiries` | guest name/email/phone when unauth; message required; contact method enum |
| 7 | Viewing request | `src/components/ViewingRequestForm.tsx` | `/api/viewings` | date (future), time, notes(opt) |
| 8 | Save search | `src/components/SaveSearchForm.tsx` | `/api/saved-searches` | name required |
| 9 | Become an agent | `src/app/(frontend)/become-an-agent/page.tsx` | `/api/agent-applications` | fullName, email, phone(opt), license(opt), agency(opt), experienceYears(0–60), location(opt), bio(opt), agreeToTerms=true |
| 10 | Agent review/reject | `src/components/ReviewProperty.tsx` | `/api/properties/review` | reject requires reason (non-empty) |
| 11 | MFA verify code | `src/app/(dashboard)/dashboard/mfa/MfaClient.tsx` | `/dashboard/mfa/verify` | token = 6-digit numeric |

> Note: `verify-email/page.tsx` and `contact/page.tsx` have no user-entered form fields — excluded.

### Shared infrastructure

- **`src/lib/validation.ts`** (new) — exports:
  - Reusable Zod primitives: `emailSchema`, `phoneSchema` (Oman-friendly, optional), `passwordSchema` (min 8), `nameSchema` (1–120), `requiredString`, `optionalString`, `futureDateSchema`.
  - `formatZodErrors(result)` → `{ field: string; message: string }[]` helper.
  - `fieldError(errors, name)` → first message for a field (for inline display).
  - Centralize messages so copy stays consistent.

- **`src/lib/schemas.ts`** (new) — one exported `z.object({...})` per form (or co-located schemas next to each form; plan prefers `schemas.ts` for reuse + testability). All schemas use Zod v4 API (`z.string()`, `z.coerce.number()`, `.refine()`, `.regex()`, `.email()` — v4 native).

---

## Design decisions

1. **Zod stays client-side only.** Server routes already validate; we add a `safeParse` in each form's submit before fetch. This avoids touching API contracts and keeps the change isolated to UI.
2. **Inline errors, not one error string.** Each form keeps its existing `error` banner for server errors, and adds per-field `error` display under inputs. Fields validate on blur + on submit.
3. **No new dependencies.** `zod@4` already present. (If we later want `react-hook-form` + `@hookform/resolvers`, that's a **separate** decision — out of scope here to keep the diff minimal and verify fast.)
4. **Accessibility:** inline errors use `aria-invalid` + `aria-describedby` pointing to the message id; messages in `text-error`/`text-sm`.
5. **Design taste (from CLAUDE.md / memory):** keep input heights ~42px (`input-bordered`), small radii, no oversized pills. Errors are restrained, professional text.

---

## Phases

### Phase 0 — Shared validation foundation
- Create `src/lib/validation.ts` (primitives + helpers).
- Create `src/lib/schemas.ts` with schemas for all 11 forms.
- Add `src/lib/validation.test.ts` (vitest) covering each schema with valid + invalid cases (email format, password length, budget min≤max, experience 0–60, MFA 6-digit, agreeToTerms).
- **Verify:** `npm run test:int` (the vitest suite) green.

### Phase 1 — Auth forms (customer)
- Register, Login, Forgot password, Reset password.
- Wire `safeParse`, show field errors, disable submit while invalid.
- **Verify:** `npx tsc --noEmit` + `npm run lint` clean; manual: submit empty → see inline errors.

### Phase 2 — Customer account / dashboard forms
- ProfileForm, EnquiryForm, ViewingRequestForm, SaveSearchForm.
- Profile: budget min/max cross-field refine; password optional-but-min-8.
- Enquiry: conditional guest fields only when `authenticated=false`.
- **Verify:** `npx tsc --noEmit` + `npm run lint`; spot-check each in browser.

### Phase 3 — Agent forms
- `become-an-agent/page.tsx`, `ReviewProperty.tsx`, `MfaClient.tsx`.
- Agent application: full schema incl. `agreeToTerms` literal true + experienceYears range.
- **Verify:** `npx tsc --noEmit` + `npm run lint`.

### Phase 4 — Final verification
- `npm run test` (int + e2e where runnable) — note e2e needs a running DB; report what runs.
- `npm run build` to confirm production compile.
- Report real output (pass/fail counts).

---

## Verification gates (hard)
- `npx tsc --noEmit` → 0 errors
- `npm run lint` → 0 errors
- `npm run test:int` → all green (zod schema tests)
- `npm run build` → success

## Out of scope
- Rewriting API-route validation to Zod (server already validates; separate task if desired).
- Payload admin (`/admin`) forms.
- Adding `react-hook-form` (not required; flagged as optional future refactor).
