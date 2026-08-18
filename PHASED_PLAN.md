# PHASED PLAN — Agent Onboarding Flow ("Become an Agent")

## Context
Currently only admins can create agents (`users.role` is `fieldAdminOnly`; the `agents`
collection is `createByAdmin` + a hook requiring the linked user to already be an agent).
There is **no public path** for someone to apply to become an agent. This plan adds a
public "Become an agent" request form that submits a **pending review** record; an admin
reviews it in the Payload admin panel and approves/rejects. On approval the system
promotes the applicant to an agent (creates/updates the user + an `agents` profile).

## Design decisions
- **Review surface = Payload admin panel** (`/admin`), NOT a new dashboard page.
  Rationale: `/dashboard/admin` page does not exist in this repo (pre-existing gap), and
  the `DashboardNav` already links admins to the Payload CMS. A new `agent-applications`
  collection auto-renders a full review UI (edit status, add notes) in `/admin`. No custom
  admin UI to build/verify.
- **Approval logic lives in an `afterChange` hook** on the collection (triggered by the
  admin editing status in `/admin`), keeping the flow self-contained and DB-backed.
- **Public POST is unauthenticated** (anyone can apply) but attaches `submittedBy` when a
  logged-in user submits. Uses `overrideAccess: true` (same pattern as other public routes).
- **Notifications**: reuse the existing `notifyAdmins` pattern to alert admins on submit,
  and create an in-app `Notification` for the applicant on decision (only if a user account exists).

## Phase 1 — Data model
- New file `src/collections/AgentApplications.ts`:
  - slug `agent-applications`, group `CRM`.
  - access: `read: isAdmin`, `create: isPublic` (public submit), `update: isAdmin`,
    `delete: deleteSuperAdminOnly`.
  - fields: `fullName` (req), `email` (req, email), `phone`, `licenseNumber`, `agency`,
    `experienceYears` (number), `location` (text), `bio` (textarea), `photo` (upload→media),
    `agreeToTerms` (checkbox req), `status` (select: `pending`|`approved`|`rejected`,
    default `pending`, admin-only write), `reviewNotes` (textarea, admin-only),
    `submittedBy` (relationship→users, optional), `processedAt` (date, admin read-only).
  - `afterChange` hook (see Phase 3).
- Register `AgentApplications` in `src/payload.config.ts` collections array.
- Run `npm run generate:types` so `payload-types.ts` knows the new collection.
- **Verify**: `npx tsc --noEmit` (no errors in changed files) + `npm run lint` (no new errors).

## Phase 2 — Public submission
- New file `src/app/(frontend)/api/agent-applications/route.ts`:
  - `POST`: validate `fullName`, `email`, `agreeToTerms` (400 on missing). Enforce
    `agreeToTerms === true`. Create record with `overrideAccess: true`, attach `submittedBy`
    from `payload.auth()` if present. Notify admins ("New agent application",
    link `/admin/collections/agent-applications`). Return 201 `{ id }`.
  - Reuse `notifyAdmins` logic (extract to a shared helper or inline a local copy).
- New public page `src/app/(frontend)/become-an-agent/page.tsx` (client component):
  - Form fields matching the collection; accessible labels, inline validation, success +
    error states, `disabled` while submitting. Posts to `/api/agent-applications`, then
    shows a "Application received — we'll review it" confirmation. User-friendly.
- Discoverability:
  - Add `Become an agent` link to `src/components/Header.tsx` nav (near `Agents`).
  - Add a CTA button on `src/app/(frontend)/agents/page.tsx` linking to `/become-an-agent`.
  - (Optional) Add `Become an agent` link to customer section of `DashboardNav`.
- **Verify**: `npx tsc --noEmit` + `npm run lint` (no new errors on changed files).

## Phase 3 — Admin review + promotion
- In `AgentApplications.ts` `afterChange` hook:
  - If `status === 'approved'` and `processedAt` is empty:
    1. Find user by `email` (`payload.find` users, `overrideAccess`).
    2. If found and `role !== 'agent'`: set `role: 'agent'`, `status: 'active'`.
    3. If not found: create user `role: 'agent'`, `status: 'active'`, random 16-char password
       (generated via crypto), `name: fullName`. Link `submittedBy`/new user.
    4. Create `agents` profile (name, user, licenseNumber, phone, email, bio) with
       `overrideAccess: true`.
    5. If a user account exists, create `Notification` (type `system`, link `/dashboard`)
       "Your agent application was approved."
    6. Set `processedAt = now` on the application (guard against re-processing).
  - If `status === 'rejected'` and `processedAt` empty:
    1. Notify applicant (if user exists) "Your agent application was not approved" + `reviewNotes`.
    2. Set `processedAt`.
- **Verify**: `npx tsc --noEmit` + `npm run lint` (no new errors).

## Phase 4 — Verification & polish
- Full `npx tsc --noEmit` (confirm only the pre-existing `saved-searches/route.ts` errors remain,
  none in the new/changed files).
- Full `npm run lint` (confirm 0 new errors/warnings in touched files).
- Runtime smoke test (if DB available): start `npm run dev`, `curl -X POST /api/agent-applications`
  with valid + invalid bodies; confirm 201 and 400. Confirm `/become-an-agent` renders.
- (Optional) Add an integration test under `tests/int/` mirroring `properties-rbac.int.spec.ts`
  for the public submit + admin approval promotion. Only if the test DB is runnable here.
- Update README/CLAUDE.md only if it documents auth (skip otherwise).

## Out of scope / notes
- Building a custom `/dashboard/admin` page is NOT part of this plan (pre-existing missing
  page; review happens in Payload `/admin`). Can be a follow-up if you want an in-app review UI.
- No email service exists in this repo, so new-agent credentials rely on Payload admin reset /
  "forgot password". Noted as a known MVP limitation.
- The 2 pre-existing `saved-searches/route.ts` type errors are untouched by this plan.
