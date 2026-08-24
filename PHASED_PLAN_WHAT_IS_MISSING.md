# Implementation Plan — WHAT_IS_MISSING.md + NEXT_STEPS.md (Reconciled)

> Source docs: `WHAT_IS_MISSING.md`, `NEXT_STEPS.md`
> Date: 2026-08-24 · Status: **PLAN ONLY** (not implemented). Do not commit/git-mutate.

## 0. Reality Check — Docs Are Stale

A tree audit shows most items the docs label "missing / plan-only" are **already done and wired in**:

| Doc claims missing | Actual state in tree | Verdict |
|---|---|---|
| Zod client validation (`PHASED_PLAN_ZOD_FORMS.md`) | `src/lib/validation.ts`, `src/lib/schemas.ts` exist; wired into 10+ forms (login, register, EnquiryForm, ProfileForm, ReviewProperty, SaveSearchForm, become-an-agent, forgot/reset-password, MfaClient) | **DONE** |
| Free-tier AI models (`2026-08-20-free-models-update.md`) | `src/lib/ai/models.ts` exports `FREE_MODELS` (gemini-2.5-flash etc.); wired into `SiteSettings` provider/model dropdowns | **DONE** |
| Responsive admin forms / `FormGrid` (`FORMS-RESPONSIVE-PHASED-PLAN.md`) | `src/components/FormGrid.tsx` exists; used in login/register/ProfileForm/agent forms/ViewingRequestForm | **DONE** |
| Backend-driven theme validator | `src/lib/themeValidation.ts` (`validateTheme`) wired into `SiteSettings.theme` group | **PARTIAL** (validator done; live CSS-var injection not confirmed) |
| daisyUI adoption (`PHASED_PLAN_DAISYUI_DESIGN.md`) | daisyUI v5 loaded as plugin in `globals.css` with a `realestate` teal theme; classes used 364×`btn`, 168×`input`, 111×`badge`, … | **PARTIAL — INCOMPLETE** |

**Remaining genuine gaps** (sections 2 & 3 of the docs, plus the unfinished halves above):

1. `src/app/(frontend)/globals.css` still does `@import './styles.css'` — a **2,980-line bespoke stylesheet** that dominates the visual layer. daisyUI classes exist but the custom CSS is NOT retired.
2. Backend-driven theme bridge not live: `SiteSettings.theme` group + `validateTheme` exist, but there is no evidence the saved tokens are injected as runtime CSS variables into `(frontend)/layout.tsx` / `(dashboard)/layout.tsx`.
3. Frontend UX gaps (doc §2): mobile filter bottom-sheet, property lightbox gallery, home-page social proof (testimonials/RERA badges/stats), dark-mode + `prefers-reduced-motion` continuity.
4. Admin/CRM gaps (doc §3): notification-templates editor UI, admin session revocation (no DB-backed sessions), CSV/PDF data-export on admin tables (audit logs, reports, agent tables).

## 1. Reprioritized Roadmap

The docs' order (Zod → AI → daisyUI → Theme → Forms) is superseded because Zod/AI/Forms are done. New order maximizes user-visible value and de-risks the largest refactor:

```
Phase A: Frontend UX gaps          (user-visible polish, low risk, no schema change)
   │
Phase B: Retire styles.css + daisyUI completion   (biggest visual refactor)
   │
Phase C: Backend-Driven Theme bridge (live CSS-var injection + admin theme editor)
   │
Phase D: Admin/CRM gaps (export tooling, notification templates editor)
   │
(Phase E: Session revocation — deferred; needs DB-backed sessions table)
```

---

## Phase A — Frontend UX Gaps  (doc §2)
**Goal:** Close the visible polish gaps on public surfaces. No DB/schema change.

**Action items**
1. **Mobile filter bottom-sheet** — wrap the existing search filter panel in a `BottomSheet`/`Drawer` pattern (daisyUI `drawer` or a custom fixed bottom sheet) that is collapsed off-canvas on `<md` and toggled by a floating "Filters" button. Reuse current filter state; only change presentation.
2. **Property lightbox gallery** — extend `src/components/PropertyGallery.tsx` (already has a grid) with a click-to-open modal showing the full image; keyboard (Esc/←/→) + swipe close. Use a lightweight headless approach (no new dep) or daisyUI `modal`.
3. **Home-page social proof** — add a `SocialProof` section to `(frontend)/page.tsx`: testimonials carousel (data from a new `testimonials` — see note), RERA/trust badges, and a dynamic stats counter (listings count via Payload `find` count). Keep editorial-luxury restraint per design tokens.
4. **Theme continuity** — add `darkMode: 'class'` to the daisyUI theme config + a teal-dark `realestate-dark` theme; honor `prefers-reduced-motion` (Reveal already does; audit others).

**Verification gate:** `npx tsc --noEmit` + `npm run build` + visual smoke test at 375px / 1280px.

> Note: testimonials need a data source. Either add a `testimonials` collection (admin-managed) or hardcode 3–4 in SiteSettings. Decide in implementation; default = new `testimonials` collection (admin-managed, RBAC-gated).

---

## Phase B — Retire styles.css + Complete daisyUI Adoption  (doc §A, §3)
**Goal:** Make daisyUI the single source of component styling; delete the bespoke 2,980-line sheet.

**Action items**
1. Inventory every class in `styles.css`; map each to a daisyUI primitive or a CSS variable in `globals.css`.
2. Replace component-level custom classes in TSX with daisyUI utilities (`btn btn-primary`, `input`, `card`, `badge`, `join`, `tab`, `stats`, `alert`, `modal`). Preserve editorial-luxury flourishes via CSS vars + a thin `globals.css` layer (glass/grain), NOT `styles.css`.
3. Remove `@import './styles.css';` from `globals.css`.
4. Keep a SINGLE thin `globals.css` (tokens + daisyUI theme + a few utility classes that have no daisyUI equivalent). Target: < 200 lines.
5. Regression-pass every public + dashboard route for visual breakage.

**Verification gate:** `npm run build` green; `npm run lint` 0 new errors; screenshot-diff key pages (home, property detail, dashboard) before/after.

> Risk: this is the largest change. Do it behind a flag or in small PRs per component group. Do NOT delete `styles.css` until every consumer is migrated.

---

## Phase C — Backend-Driven Theme Bridge  (doc §B, §4)
**Goal:** `SiteSettings.theme` edits propagate live to the public site.

**Action items**
1. Confirm `SiteSettings.theme` group fields cover: `primaryColor`, `hoverColor`, `base100/200/300`, `alertColors`, `borderRadius` (validator `validateTheme` already enforces saturation ≤80% + blocks AI-purple).
2. In `(frontend)/layout.tsx` and `(dashboard)/layout.tsx`, fetch `SiteSettings` (cached) and inject a `<style>`/inline CSS vars block mapping theme fields → `--color-primary`, `--radius-*` etc. consumed by the daisyUI `realestate` theme.
3. Wire the admin SiteSettings theme editor so "Save" updates the global instantly (Payload global revalidation).
4. Hard-fail safe: if theme empty/invalid, fall back to the compiled daisyUI `realestate` defaults.

**Verification gate:** toggle primary color in admin → save → public home reflects change without redeploy. `npm run build` green.

---

## Phase D — Admin / CRM Gaps  (doc §3)
**Goal:** Complete the super-admin/agent tooling.

**Action items**
1. **CSV/PDF export** — add export buttons to the Audit Logs table and Reports page (admin), and agent tables (leads/customers). Client-side CSV (`Blob`+`URL.createObjectURL`); PDF via a lazy `jspdf` import (only loaded on click). RBAC-gated (admin/super_admin).
2. **Notification templates editor** — the `notifications` collection exists. Add an admin UI (under Control Center) to create/edit/preview templates (email + in-app), with variable tokens documented inline.
3. **Session revocation** (Phase E, deferred) — requires a DB-backed sessions table. Add `sessions` collection + record on login; Security Center lists active sessions with a Revoke action. **Defer** until sessions table exists; note as Phase E.

**Verification gate:** export downloads valid CSV; template edit persists; `tsc`/`lint`/`build` green.

---

## 2. Quality Gate Protocol (per NEXT_STEPS.md)

Before marking any phase complete, from repo root:

```bash
npm run generate:types   # regenerate payload-types
npx tsc --noEmit         # 0 TS errors in modified files
npm run lint             # 0 new errors/warnings
npm run build            # green
```

No `git commit` / `git push` unless explicitly requested.

## 3. Suggested Sequencing for This Session

- **A** is the safest first ship (visible, no schema risk).
- **B** is the highest-value but highest-risk — recommend doing it after A, in component-group chunks.
- **C** depends on B's CSS-var foundation; do right after B.
- **D** is independent; can run in parallel with A.
- **E** (sessions) is a separate infra task — defer.

**Recommendation:** start with **Phase A (mobile filter bottom-sheet + lightbox + social proof)** as the immediate, low-risk, user-visible win, then tackle **Phase B** as the main refactor.
