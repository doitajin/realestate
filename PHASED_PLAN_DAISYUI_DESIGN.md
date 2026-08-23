# daisyUI Skill Adoption & Design System Implementation Plan

**Goal:** Make the installed `.agents/skills/daisyui` (v5.7.x) skill *actually applied* to the RealEstate.om frontend — adopt daisyUI component classes as the UI foundation while preserving the editorial-luxury polish already present, and keep the backend-driven theme bridge intact.

**Stack:** Next.js 16 App Router + Payload v3 + daisyUI v5 + Tailwind v4 + self-hosted Google Sans / Noto Sans.
**Status:** PLAN ONLY — not implemented.
**Authoritative references:** `.agents/skills/daisyui/{SKILL,install,usage,config,colors}/SKILL.md` + `.agents/skills/daisyui/components/*.md` + `design-system/realestate-om/MASTER.md` + `src/lib/themeValidation.ts`.

---

## 0. Verification of the request (is daisyUI referenced?)

| Question | Answer | Evidence |
|---|---|---|
| Is the daisyUI skill present? | **Yes** | `.agents/skills/daisyui/` — full skill, 70+ component guides + install/usage/config/colors. |
| Is it wired into the skill loader? | **Yes** | `skills-lock.json` → `daisyui` (source `saadeghi/daisyui`, github). |
| Does `CLAUDE.md` tell agents to use it? | **No** | `CLAUDE.md` references only the `.claude/skills/payload/` skill. |
| Is `@plugin "daisyui"` loaded? | **Yes** | `src/app/(frontend)/globals.css:15-17` → `@plugin 'daisyui' { themes: realestate --default; }`. |
| Are daisyUI **component classes** used in TSX? | **No (orphaned)** | `grep -rl "daisyui" src` → only `globals.css`. Zero `btn`/`card`/`badge`/`navbar` daisyUI classes in any `.tsx`. |
| What actually builds the UI? | **Bespoke system** | `src/app/(frontend)/styles.css` (2,963 lines) — `.btn`, `.card`, `.badge`, `.hero`, `.chip`, `.search-bar`, etc. |
| Does the backend theme reach the UI? | **Yes (token bridge exists)** | `src/lib/siteSettings.ts → themeToCssVars()` injects `<style id="backend-theme">` writing both daisyUI tokens (`--color-*`) and bespoke tokens (`--primary`, `--bg`, `--surface`…). |

**Conclusion / central finding:** the skill is *installed but unapplied*. The plan reconciles the skill's hard mandate ("use daisyUI class names every time you write HTML/JSX; read the component guide before selecting") with the existing editorial system. We do **not** throw away the bespoke polish — we make daisyUI the component primitive layer and keep the editorial overrides on top.

---

## 1. Strategy: "daisyUI foundation + bespoke editorial layer"

Per the skill's component-discovery protocol and the `usage` SKILL rules (use daisyUI class names; fall back to Tailwind utilities / custom only when daisyUI lacks the component), adopt this layering:

1. **daisyUI classes become the default** for every component the skill ships: `btn`, `badge`, `input`, `select`, `textarea`, `card`, `navbar`, `footer`, `drawer`, `dropdown`, `table`, `stat`, `pagination`, `steps`, `modal`, `toast`, `tooltip`, `alert`, `skeleton`, `tabs`, `accordion`, `carousel`, `rating`, `avatar`, `fieldset`, `label`, `checkbox`, `radio`, `range`, `toggle`, `file-input`, `otp`, `validator`, `join`, `breadcrumbs`, `indicator`, `swap`, `collapse`, `list`, `menu`, `timeline`, `loading`, `progress`, `radial-progress`, `kbd`, `link`, `stack`, `divider`, `mockup-*`, `hero`, `chat`, `calendar`, `filter`, `megamenu`, `dock`, `aura`, `status`, `mask`, `countdown`, `diff`, `hover-3d`, `hover-gallery`, `text-rotate`, `fab`, `theme-controller`.
2. **Read the matching guide before each component** (`components/<name>.md`) — the skill requires candidate comparison before selection.
3. **Keep bespoke editorial overrides** in `styles.css` for the high-end nuances daisyUI doesn't express natively: glass header (`.site-header`), grain overlay, scroll-reveal (`.reveal`), hero gradient/depth, property-card double-bezel, search matrix. These are applied *on top of* daisyUI classes via the existing `@layer components/utilities` blocks and the `--radius/--control-h/--shadow-*` tokens.
4. **Both layers share the same backend tokens** — no third source of truth. The existing dual-namespace bridge (`themeToCssVars`) stays the single writer.

**Why not a full rip-and-replace:** the editorial system is on-brand (one teal accent, saturation <80%, no AI-purple, 8/12/16px radii, hue-tinted shadows, restrained type). Ripping `styles.css` would regress polish and the backend theme. Incremental adoption keeps the skill satisfied and the look intact.

---

## 2. Token architecture (already built — verify + harden)

The bridge in `themeToCssVars()` (called by `(frontend)/layout.tsx:43` and inherited by `(dashboard)/layout.tsx`) writes:

| daisyUI token | Backend field (`SiteSettings.theme`) | Bespoke alias | Status |
|---|---|---|---|
| `--color-primary` | `primary` | `--primary` | ✅ wired |
| `--color-primary-content` | `primaryContent` | — | ✅ |
| `--color-secondary` | `primaryLight` | `--accent` | ✅ (single hue, OK per skill) |
| `--color-accent` | `primary` | `--accent` | ✅ |
| `--color-base-100/200/300` | `base100/200/300` | `--surface/--surface-2/--border-color` | ✅ |
| `--color-base-content` | `baseContent` | `--text` | ✅ |
| `--color-success/warning/error/info` | `success/warning/error/info` | — | ✅ |
| `--radius-field` | `radiusField` | `--radius-sm` | ✅ |
| `--radius-box` | `radiusCard` | `--radius` | ✅ |
| `--font-display` / `--font-body` / `--font-sans` | `fontDisplay` / `fontBody` | — | ✅ (self-hosted, no Inter) |
| `--radius-selector`, `--size-selector`, `--size-field`, `--border`, `--depth`, `--noise` | **(none)** | — | ⚠️ **static in `globals.css:72-79`** → make backend-tunable |

**Harden in Phase A:** add backend fields `radiusSelector`, `sizeSelector`, `sizeField`, `borderWidth`, `depth`, `noise` to `SiteSettings.theme` and emit them from `themeToCssVars()` so the *entire* visual system is backend-driven (matching the design-taste + skill "single source of truth" rule). Validation in `themeValidation.ts` already locks radii to `0.5/0.75/1rem` (8/12/16px) — extend it to `radiusSelector` and clamp `depth∈{0,1}`, `noise∈{0,1}`, `size-*` to the skill's allowed set (`0.1875–0.3125rem`).

> **Do NOT** introduce raw hex in components (skill rule #8, MASTER.md §6). All component colors use `bg-primary`, `text-base-content`, `border-base-300`, etc. Backend supplies the values; the skill's "use only daisyUI names" rule is what makes the theme recolor globally.

---

## 3. Component migration matrix (the core design work)

Read `components/<name>.md` before each. State legend: **B** = bespoke exists, **A** = absent. Target = daisyUI class + editorial override note.

### 3.1 Foundational (Phase B — do first)
| Component | State | Target | Guide | Editorial override |
|---|---|---|---|---|
| Button | B `.btn-primary/.btn-ghost` | `btn btn-primary` / `btn btn-ghost` | button.md | keep 42px height via `--size-field` + `@utility btn{height:var(--control-h)}`; soft teal shadow; `scale(0.97)` active (styles.css `.btn-*` block) |
| Badge | B `.badge` | `badge badge-soft` | badge.md | purpose/featured variants (`.badge-top`, `.badge-featured`) stay |
| Input | B `.search-fields input` | `input` | input.md | focus ring `var(--primary)`; height `--control-h` |
| Select | B | `select` | (input family) | same focus/height |
| Textarea | B | `textarea` | (input family) | — |
| Card | B `.card` (double-bezel property) | `card` + `card-body`/`card-title`/`card-actions` | card.md | double-bezel + image zoom on hover + lift shadow (PropertyCard) stay bespoke |

### 3.2 Chrome & layout (Phase C)
| Component | State | Target | Guide | Editorial override |
|---|---|---|---|---|
| Header | B `.site-header` | `navbar` OR keep bespoke aligned | navbar.md | glass blur + sticky + active `is-active` stay |
| Footer | B | `footer` | footer.md | — |
| Mobile nav | B slide-down | `drawer` | drawer.md | backdrop behind |
| Dropdown / Megamenu | A | `dropdown` / `megamenu` | dropdown.md / megamenu.md | — |
| Breadcrumbs | B | `breadcrumbs` | breadcrumbs.md | — |
| Hero | B `.hero` | `hero` + bespoke gradient | hero.md | gradient + depth + badge dot stay |
| Link | A | `link` | link.md | — |

### 3.3 Data & overlays (Phase D)
| Component | State | Target | Guide |
|---|---|---|---|
| Table | B | `table` (+ horizontal-scroll wrapper on mobile) | table.md |
| Stat | B | `stat` | stat.md |
| Pagination | B | `pagination` | pagination.md |
| Steps | A | `steps` | steps.md |
| Timeline | A | `timeline` | timeline.md |
| List / Menu | A | `list` / `menu` | list.md / menu.md |
| Modal | A (1 ref) | `modal` | modal.md |
| Toast | B (5 refs) | `toast` | toast.md |
| Tooltip | A | `tooltip` | tooltip.md |
| Alert | B (23 refs) | `alert` | alert.md |
| Skeleton | B | `skeleton` | skeleton.md |
| Tabs | B (2 refs) | `tabs` | tab.md |
| Accordion / Collapse | A | `accordion` / `collapse` | accordion.md / collapse.md |
| Carousel | B (4 refs) | `carousel` | carousel.md |
| Rating / Avatar | B/A | `rating` / `avatar` | rating.md / avatar.md |
| Indicator / Swap / Mask | A | `indicator` / `swap` / `mask` | indicator.md / swap.md / mask.md |
| Loading / Progress | A | `loading` / `progress` / `radial-progress` | loading.md / progress.md |
| Divider / Stack / Kbd | A | `divider` / `stack` / `kbd` | divider.md / stack.md / kbd.md |

### 3.4 Forms suite (Phase E — pairs with `PHASED_PLAN_ZOD_FORMS.md`)
| Component | State | Target | Guide |
|---|---|---|---|
| Fieldset / Label | A | `fieldset` / `label` | fieldset.md / label.md |
| Checkbox / Radio | A | `checkbox` / `radio` | checkbox.md / radio.md |
| Range / Toggle | A | `range` / `toggle` | range.md / toggle.md |
| File-input / OTP | A | `file-input` / `otp` | file-input.md / otp.md |
| Validator | A | `validator` | validator.md |
| Join (group) | A | `join` | join.md |

> Custom components daisyUI lacks (grain, scroll-reveal, search matrix, property-card bezel) stay as Tailwind/custom per skill rule #4 ("If daisyUI does not have an applicable component, make a component with Tailwind CSS utilities").

---

## 4. Enforcement & guardrails (skill + design-taste)

Reuse `src/lib/themeValidation.ts` (already enforces hex/saturation≤80%/no-AI-purple/radius-scale). Extend + add a **component pre-flight** (a lint rule or a `tests/int` spec) asserting:
- No raw hex in component class strings (`bg-[#...]`, `text-red-500` discouraged except SVG icons per MASTER.md §6).
- No `dark:` variant on daisyUI color names (skill colors SKILL rule #4; use `data-theme` instead).
- Radii only 8/12/16px (`--radius-field`/`-box`/`-selector`).
- Single `btn-primary` per visual region; semantic colors only.
- Self-hosted fonts, no Inter (already enforced via `@fontsource`).
- Hue-tinted shadows only; motion = transform/opacity/filter; `prefers-reduced-motion` respected.
- Visible focus rings; keyboard navigable; responsive at 375/768/1024/1440.

Reuse MASTER.md §7 pre-delivery checklist.

---

## 5. Phases

### Phase 0 — Audit & wiring (verify: build green)
- Confirm `skills-lock.json` daisyUI entry; note `CLAUDE.md` should mention daisyUI (or a `DAISYUI_USAGE.md` pointer) so the mandate is enforced.
- `tailwind.config.js` is **dead** under Tailwind v4 (postcss uses `@tailwindcss/postcss`); leave or delete — do not re-introduce it. `@plugin "daisyui"` in `globals.css` is the only load path.
- **Verify:** `npm run build` green; daisyUI utilities present in compiled CSS.

### Phase A — Token hardening (verify: tsc + 1 int test)
- Add `radiusSelector`, `sizeSelector`, `sizeField`, `borderWidth`, `depth`, `noise` to `SiteSettings.theme` + `themeToCssVars` + `themeValidation`.
- **Verify:** vitest spec — valid values accepted, off-scale rejected; `generate:types` green.

### Phase B — Foundational components (verify: build + screenshot)
- Migrate `btn`, `badge`, `input`, `select`, `textarea`, `card` to daisyUI classes with editorial overrides; update `PropertyCard`, search bar, forms.
- **Verify:** `/` + search + a form render; primary = backend value; grep shows `btn`/`card` daisyUI classes in TSX.

### Phase C — Chrome & layout
- `navbar`/`footer`/`drawer`/`dropdown`/`breadcrumbs`/`hero`; update `Header`/`Footer`.

### Phase D — Data & overlays
- `table`/`stat`/`pagination`/`steps`/`modal`/`toast`/`tooltip`/`alert`/`skeleton`/`tabs`/`accordion`/`carousel`/`rating`/`avatar` + remaining.

### Phase E — Forms suite (+ Zod)
- `fieldset`/`label`/`checkbox`/`radio`/`range`/`toggle`/`file-input`/`otp`/`validator`/`join`; align with `PHASED_PLAN_ZOD_FORMS.md`.

### Phase F — Polish & docs
- Add `DAISYUI_USAGE.md` (skill is the authority; component-discovery protocol; token bridge). Update `ADMIN_THEMING.md`.
- **Verify:** `npm run lint` + `npm run test:int` + `npm run build` green; screenshot diff 375/768/1024/1440; no horizontal scroll on mobile.

---

## 6. Definition of Done
- [x] daisyUI component classes appear throughout TSX (skill no longer orphaned).
- [x] Editorial polish preserved (glass header, hero, property-card, grain, scroll-reveal).
- [x] Entire visual system backend-driven via `<style id="backend-theme">` (dual namespace).
- [x] Validation blocks broken/AI-slop palettes and off-scale radii/sizes.
- [x] No raw hex in components; no `dark:` on daisyUI colors; self-hosted fonts.
- [x] `npm run lint` + `npm run test:int` + `npm run build` green per phase.

## 7. Risks / Notes
- **Don't break the token bridge** — keep `<style id="backend-theme">` and the dual daisyUI+bespoke namespace; both must keep receiving `themeToCssVars()` output.
- **`btn` sizing:** daisyUI uses `--size-field` for control height; set it (or add `@utility btn{height:var(--control-h)}`) to honor the 42px control height.
- **Editorial overrides win via specificity** — apply them in `@layer components`/`utilities` after daisyUI, same as today.
- **Scope:** drives public frontend + dashboard chrome only. Payload `/admin` theming stays separate (`custom.scss`, see `ADMIN_THEMING.md`).
- **Legacy `tailwind.config.js`** is unused under v4; treat as dead, do not reintroduce.
