# Next Steps — RealEstate.om Implementation Roadmap

This document outlines the recommended, prioritized implementation roadmap to execute the remaining planned phases of the project.

---

## 1. Prioritized Implementation Path

To maximize development velocity and minimize deployment risk, we recommend tackling the missing plans in the following sequence:

```
┌───────────────────────────────────────┐
│ Phase 1: Client-Side Zod Validation  │  ◄── Quick win, low risk, immediate user benefit
└───────────────────┬───────────────────┘
                    ▼
┌───────────────────────────────────────┐
│ Phase 2: Free-Tier AI Model Catalog   │  ◄── Brings operating cost to $0, configuration-driven
└───────────────────┬───────────────────┘
                    ▼
┌───────────────────────────────────────┐
│ Phase 3: daisyUI Core Adoption        │  ◄── Replaces bespoke CSS layers with standard classes
└───────────────────┬───────────────────┘
                    ▼
┌───────────────────────────────────────┐
│ Phase 4: Backend-Driven Themes        │  ◄── Connects daisyUI design tokens to admin DB settings
└───────────────────┬───────────────────┘
                    ▼
┌───────────────────────────────────────┐
│ Phase 5: Admin Forms Refactoring     │  ◄── Streamlines remaining 26 smaller Payload collections
└───────────────────────────────────────┘
```

---

## 2. Actionable Phase Blueprints

### Phase 1: Zod Client-Side validation (`PHASED_PLAN_ZOD_FORMS.md`)
*   **Action Items:**
    1.  Create `src/lib/validation.ts` to export standard Zod v4 primitives (`emailSchema`, `passwordSchema`, `phoneSchema`).
    2.  Create `src/lib/schemas.ts` and define validation objects for each public frontend form (Login, Register, Enquiry, Profile, Agent Application, etc.).
    3.  Integrate client-side validation using `.safeParse()` directly inside the forms' `onSubmit` handlers.
    4.  Update the JSX layout of the forms to display dynamic, inline red warning texts under invalid fields.
*   **Verification Gate:** `npx tsc --noEmit` + local smoke test of field errors.

### Phase 2: Central AI Configuration Free-Tier Models (`2026-08-20-free-models-update.md`)
*   **Action Items:**
    1.  Update `src/lib/ai/models.ts` to export a `FREE_MODELS` catalog.
    2.  Set Option A (cost-first defaults) across the provider list (e.g., `gemini-2.5-flash` as the default Gemini provider model).
    3.  Populate model dropdown selections inside `src/payload.config.ts` from `FREE_MODELS`.
    4.  Add a robust schema `validate` hook on `SiteSettings.theme` to ensure typed inputs match active free models.
*   **Verification Gate:** `npm run test:int` (confirm 45/45 test suites pass).

### Phase 3: daisyUI Adoption & Refactoring (`PHASED_PLAN_DAISYUI_DESIGN.md`)
*   **Action Items:**
    1.  Conduct a component-by-component pass to replace custom visual styles with native daisyUI helper utility classes.
    2.  Adhere to `components/<component>.md` guides for button, badge, input, card, and layout navigation (header/footer).
    3.  Preserve the premium "editorial-luxury" polish by keeping key glass filters and grain overlay selectors on top of daisyUI primitives.
*   **Verification Gate:** `npm run build` to ensure stylesheet and compiler optimizations are healthy.

### Phase 4: Backend-Driven Theme Bridge (`PHASED_PLAN_BACKEND_DRIVEN_THEME.md`)
*   **Action Items:**
    1.  Extend the `SiteSettings` collection inside `src/globals/SiteSettings.ts` to include a `theme` group.
    2.  Configure fields for primary color, hover colors, bases (100, 200, 300), semantic alert colors, and border radii.
    3.  Inject these dynamic values inside the root Next.js layouts (`(frontend)/layout.tsx` and `(dashboard)/layout.tsx`) as inline CSS variables.
    4.  Hook into `src/lib/themeValidation.ts` to enforce a saturation check (≤80%) and block "AI-purple" hues.
*   **Verification Gate:** Toggle colors in the admin settings panel, hit save, and verify instant global updates on the public site.

### Phase 5: Responsive Admin Panels (`FORMS-RESPONSIVE-PHASED-PLAN.md`)
*   **Action Items:**
    1.  Group fields across the remaining 26 admin collections into `tabs` or side-by-side `row` layouts.
    2.  Set `admin: { width: '50%' }` or `admin: { width: '33%' }` to arrange fields horizontally.
    3.  Build the responsive client-side React helper component `src/components/FormGrid.tsx`.
*   **Verification Gate:** Build check + visual review of the `/admin` collections dashboard.

---

## 3. The Quality Gate Protocol

Before marking any phase complete, execute the following validation commands from the repository root:

```bash
# 1. Regenerate TypeScript schema types
npm run generate:types

# 2. Strict type check (no TS errors allowed in modified files)
npx tsc --noEmit

# 3. Linter validation (0 new errors/warnings)
npm run lint

# 4. Run entire integration test suite
npm run test:int
```
