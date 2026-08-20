# Analysis — `design-system/realestate-om/MASTER.md`

> ## 🛑 URGENT BUG FIX (build-blocking)
> **Symptom:** `Parsing CSS source code failed ./src/app/(frontend)/globals.css (2:1)`
> **Root cause:** A UTF-8 BOM (`EF BB BF`, rendered `ï»¿`) was prepended to
> `src/app/(frontend)/globals.css`. `git diff` shows the first line changed from
> `@import './styles.css';` to `ï»¿@import './styles.css';`. Tailwind v4's CSS
> parser (Lightning CSS) rejects a leading BOM, surfacing the error at (2:1).
> **Only `globals.css` is affected** — `styles.css`, `layout.tsx`, `siteSettings.ts`,
> `themeValidation.ts`, `SiteSettings.ts` were checked and have NO BOM.
> **Fix (single, safe edit):** strip the BOM so the file begins with `@import`.
> PowerShell:
> ```powershell
> $p = "src/app/(frontend)/globals.css"
> $t = Get-Content -LiteralPath $p -Raw
> if ($t.Length -and $t[0] -eq [char]0xFEFF) { Set-Content -LiteralPath $p -Value $t.TrimStart([char]0xFEFF) -Encoding UTF8NoBOM -NoNewline }
> ```
> Or open the file, delete the invisible char before `@import`, re-save as UTF-8 **without** BOM.
> Verify: re-run the build / `next dev`; the error must disappear. No other
> content changes are needed — the radius-pill edit (line 48) is valid CSS.

**Scope:** Audit of the v2 design system master doc against what the codebase
actually implements. The frontend is a Next.js (App Router) + Payload CMS app
with **two parallel CSS architectures**:

- `src/app/(frontend)/styles.css` — hand-written bespoke component classes
  (`.btn-primary`, `.card`, `.hero`, `.filter-panel`, …) reading **custom**
  tokens (`--primary`, `--bg`, `--surface`, `--shadow-soft`, …). This is the
  system most components use.
- `src/app/(frontend)/globals.css` — Tailwind v4 + **daisyUI v5** with
  `@theme` tokens (`--font-display`, `--shadow-lift`, …) and daisyUI color
  tokens (`--color-primary`, `--color-base-100`, …) plus utility classes
  (`bg-base-100`, `shadow`, `btn-sm`).
- `src/lib/siteSettings.ts` `themeToCssVars()` injects a runtime
  `<style id="backend-theme">` setting **daisyUI** token names
  (`--color-primary`, `--color-base-100`, …) — the headline "CMS theme
  override" feature.
- `src/app/(payload)/custom.scss` is a **separate** admin theme (limestone /
  copper / blueprint). Not part of this doc — expected to diverge.

---

## Verdict
The doc is well-structured and mostly accurate on *intent* (palette, radii,
shadows, motion, anti-patterns), but it describes a **single canonical system**
while the code runs **two divergent token systems with conflicting values**, and
the runtime theme override **does not reach most components**. Treat the doc as
aspirational; the gaps below are concrete and fixable.

---

## 1. Critical: runtime theme override is disconnected from most components
- `themeToCssVars()` (siteSettings.ts:35-55) only writes daisyUI tokens
  (`--color-primary`, `--color-base-100`, `--color-base-content`, …).
- The bespoke classes that dominate the UI read **different** token names:
  `.btn-primary` → `var(--primary)` (styles.css:120), `.card` →
  `var(--surface)` (styles.css:480), body → `var(--bg)` (styles.css:38).
- Net result: changing `SiteSettings.theme` in the CMS re-skins only the few
  daisyUI-classed components (e.g. `DeveloperCard` `bg-base-100 shadow`,
  DeveloperCard.tsx:5), **not** the `.btn-primary` / `.card` components that
  make up the bulk of the portal. This directly undermines MASTER §1 ("backend
  writes CSS custom properties at runtime") and §7 ("Backend theme override
  applied via `<style id="backend-theme">`").
- **Fix:** have `themeToCssVars()` also emit the bespoke token names
  (`--primary`, `--primary-600`, `--bg`, `--surface`, `--surface-2`,
  `--text`, `--muted`, `--border-color`, `--shadow-soft`, `--shadow-lift`,
  `--radius`, `--radius-sm`), OR migrate bespoke components to daisyUI tokens.
  Pick one source of truth.

## 2. Conflicting "primary" hex across systems (and inside the doc)
- Bespoke light `--primary: #0c615a` (styles.css:14) — matches MASTER §1.2.
- daisyUI `--color-primary: #146356` (globals.css:58); layout viewport fallback
  `#146356` (layout.tsx:40).
- MASTER is **internally inconsistent**: §1.2 says `--primary: #0C615A` but §1.4
  daisyUI mapping says `primary: #146356`.
- **Fix:** choose one canonical primary (recommend `#0C615A` for brand
  contrast; note `themeToCssVars`/DEFAULT_THEME must match) and align §1.2, §1.4,
  globals.css, layout.tsx, and `themeValidation` DEFAULT_THEME.

## 3. Pill radius contradicts the doc
- MASTER §3.2: `--radius-pill: 999px` (status pills only).
- globals.css:48: `--radius-pill: 0.5rem` with comment "not pill -- square-ish".
- styles.css never uses a pill radius; badges use `--radius-sm` (8px).
- **Fix:** align token value and component usage, or update the doc to reflect
  the square-ish intent.

## 4. Dark-mode shadows violate the "hue-tinted, never pure black" rule
- MASTER §3.3 / §6: shadows must be hue-tinted rgba, never pure black.
- Light tokens comply (`rgba(15,23,32,…)`).
- Dark override (styles.css:2402-2403) uses `rgba(0,0,0,…)` pure black.
- **Fix:** use a cool hue-tinted dark shadow, e.g. `rgba(0,0,0,…)` →
  `rgba(8,12,14,…)`.

## 5. Hybrid class usage is undocumented
- Components mix daisyUI utilities and bespoke classes
  (e.g. `className="card developer-card bg-base-100 shadow"`,
  DeveloperCard.tsx:5; `btn btn-ghost btn-sm`, FilterPanel.tsx:36).
- MASTER §1.4 implies daisyUI for `btn`/`menu` but the bespoke `.btn-primary`
  is **not** a daisyUI class and is the de-facto standard.
- **Fix:** add a "class system" section stating which system is canonical for
  each component type and forbid mixing in the same element (or document the
  allowed utility layer).

## 6. Type/space token duplication & single-source-of-truth gaps
- `--text-*` and `--space-*` tokens are defined **twice**: in the MASTER doc and
  in styles.css (lines 1937-1969 additive block), but the daisyUI `@theme`
  block does **not** declare `--text-*`/`--space-*` (only shadows/radii/ease).
  Tailwind utilities won't have the documented spacing scale unless mapped.
- **Fix:** generate tokens once (a single `:root`/daisyUI `@theme` block) and
  reference MASTER as the spec; consider a CI check that tokens in MASTER and
  code match.

## 7. Minor / cosmetic
- Filter sticky `top: 88px` (MASTER §4.5, styles.css:643) but the 768px media
  query sets `top: 80px` (styles.css:1875) — minor inconsistency.
- MASTER §4.6 dashboard sidebar "250px" is not enforced by any specific class;
  `.listing` uses 280px, property-detail 360px.
- `@fontsource/google-sans` (globals.css:4) — Google Sans is proprietary;
  verify the fontsource package ships a licensed/equivalent face to avoid a
  compliance gap ("self-hosted, offline-safe" claim). Noto Sans side is fine.
- Stray dev artifact: `impeccable-live` `<script src="http://localhost:8400/live.js">`
  injected in layout.tsx:78-79 — remove before any delivery.
- `design-system/realestate-om/pages/` is empty — the override mechanism
  (MASTER top logic) has no consumers yet; create at least the high-priority
  page files (home, search, property-detail, dashboard) or note them as TODO.

---

## What MASTER gets right (keep)
- Palette, radii (8/12/16), shadow recipes, haptic easing, transform+opacity
  motion, and the anti-patterns list all match the implementation and are good.
- Header glass bar (60px, white/72%, blur 16px), card hover lift -4px + image
  scale 1.05, eyebrow tracking/uppercase all match styles.css.
- Dark-mode **token** values in §1.1 match styles.css:2389-2404 exactly (good —
  except the pure-black shadow noted in #4).

---

## Prioritized remediation
1. **(P0)** Bridge `themeToCssVars()` → bespoke tokens so CMS theming reaches
   the whole app (#1).
2. **(P0)** Unify the primary hex across MASTER §1.2/§1.4, globals.css,
   layout.tsx, DEFAULT_THEME (#2).
3. **(P1)** Align `--radius-pill` and forbid pure-black dark shadows (#3, #4).
4. **(P1)** Document the class-system boundary (bespoke vs daisyUI) and add a
   token single-source-of-truth + CI equality check (#5, #6).
5. **(P2)** Clean dev artifacts, verify font licensing, seed `pages/` overrides
   (#7).

## Open questions for the user
- Is the **bespoke `styles.css`** system or **daisyUI/Tailwind** the intended
  long-term canonical system? (Determines whether #1 emits bespoke tokens or we
  migrate components.)
- Which primary is the real brand color — `#0C615A` or `#146356`?
