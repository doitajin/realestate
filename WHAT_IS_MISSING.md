# What is Missing — RealEstate.om

Based on a comprehensive audit of the codebase, existing implementation state, and comparison against the project specifications, the following features, components, and optimizations are **missing, in-progress, or planned-only**.

---

## 1. Unimplemented Phased Plans
These plans exist as structured markdown blueprints in the workspace root but are **not yet implemented** in the active codebase:

### A. daisyUI Skill Adoption (`PHASED_PLAN_DAISYUI_DESIGN.md`)
*   **Status:** Plan only — completely unapplied.
*   **What is Missing:** Although `daisyui` (v5.7.x) is loaded as a Tailwind plugin in `globals.css`, **zero** daisyUI component classes (e.g., `btn`, `card`, `badge`, `navbar`, `input`, `select`, `join`) are used in our React/TSX views.
*   **Current Alternative:** The frontend relies on a massive bespoke stylesheet (`styles.css` with ~3,000 lines) which duplicates several layout/component concerns.

### B. Backend-Driven Frontend Theme (`PHASED_PLAN_BACKEND_DRIVEN_THEME.md`)
*   **Status:** Plan only — not implemented.
*   **What is Missing:** Colors (such as the default pine green `#146356`), radii scales, and font stacks are hardcoded across custom CSS and Tailwind configuration utilities.
*   **Goal:** Bind these design tokens directly to the `site-settings` global collection inside Payload, creating a single source of truth so the entire public visual identity can be updated at runtime from the admin dashboard.

### C. Zod Client-Side Form Validation (`PHASED_PLAN_ZOD_FORMS.md`)
*   **Status:** Plan only — not implemented.
*   **What is Missing:** Frontend forms (Login, Register, Enquiry, Viewing Request, Profile, and Agent Application) rely strictly on HTML5 attributes (`required`, `minLength`) and server-side responses. There is no inline, instant, client-side input validation or custom error feedback as the user types/blurs.

### D. Responsive Multi-Column Forms Consistency (`FORMS-RESPONSIVE-PHASED-PLAN.md`)
*   **Status:** Plan only — not implemented.
*   **What is Missing:** The main `properties` collection (~96 fields) has been beautifully organized into tabs and rows, but the remaining **26 smaller admin collections** (e.g., `Users`, `Enquiries`, `Agents`, `Projects`, `Locations`) remain flat, single-column vertical scrolls in the Payload admin edit panel.
*   **Goal:** Reorganize these 26 collections using tabs/rows and build a shared `FormGrid` component to standardize client-side responsive form layouts.

### E. Free-Tier Central AI Models (`.hermes/plans/2026-08-20-free-models-update.md`)
*   **Status:** Plan only — not implemented.
*   **What is Missing:** The centralized AI provider selection lists and default configuration options are currently optimized for paid tiers.
*   **Goal:** Integrate a curated catalog of **$0-cost (free-to-start) models** (e.g., `gemini-2.5-flash`, `gpt-4.1-mini` low-cost, `mistral-small-latest`, and OpenRouter `:free` models) into the dropdown lists of both the property field generator and the customer chatbot.

---

## 2. Front-End UI / UX Gaps (Visual Refinements)
Per `FRONTEND_DESIGN_ANALYSIS.md`, the following elements are missing from the public web surfaces:

*   **Filter Bottom Sheet (Mobile Search):** On mobile viewports, the search filter panel collapses completely out of view. It lacks a mobile-friendly bottom-sheet toggle and drawer overlay.
*   **Lightbox Gallery (Property Details):** The property detail page displays a premium grid gallery but lacks a lightbox modal to allow full-screen image viewing when an image is clicked.
*   **Home Page Social Proof:** Missing a dedicated testimonials carousel, trust badges (e.g., RERA license verification), or dynamic stats counters (e.g., "1,200+ verified listings") to elevate the editorial-luxury feel.
*   **Theme Continuity:** Dark mode support and explicit `prefers-reduced-motion` safety hooks are missing from custom Tailwind configurations.

---

## 3. Administrative & CRM Feature Gaps
*   **Notification Templates Editor:** The database has a `notifications` collection, but there is no administrator-facing interface to visually edit, preview, or manage automated notification templates.
*   **Admin Session Revocation:** While the Security Center tracks active administrators and live events, the ability to selectively revoke active login sessions is deferred due to the lack of dedicated database-backed sessions.
*   **Data Export Tooling:** Admin activity auditing is fully immutable and complete, but custom UI tables lack standard CSV/PDF data export utility buttons.
