# Frontend Refinement — Professional / Editorial-Luxury Pass

**Scope:** Refine the existing public frontend (built in the previous pass) per direct
feedback. This is a *refinement* (impeccable: "refinement preserves; redesign replaces")
— keep the Oman real-estate identity, teal accent, structure, and copy; fix the specific
defects called out.

**Design read:** trust-first real-estate listings portal (Oman), editorial-luxury /
professional language. Stack unchanged (Tailwind v4 + daisyUI v5 + custom CSS).
Fonts swapped OFF Inter to **Geist** (sans/UI) + **Playfair Display** (serif display),
loaded self-hosted via `@fontsource/*` (npm registry is reachable; Google Fonts is not,
so `next/font/google` is out). Dials tuned down to restrained/professional.

**Skills applied:**
- `design-taste-frontend-v1` — bans Inter; mandates non-Inter display font, standard
  (not oversized) H1, mobile-first collapse (`w-full px-4` below 768px), no AI slop.
- `high-end-visual-design` — Editorial Luxury archetype (serif display, generous
  whitespace, film-grain, refined surfaces).
- `impeccable` (quieter / craft-floor) — refinement preserves identity; tone down the
  oversized buttons and type; production-clean.

**Reference files:** `src/app/(frontend)/globals.css`, `src/app/(frontend)/styles.css`,
`src/app/(frontend)/layout.tsx`, `src/app/(frontend)/page.tsx`,
`src/components/Header.tsx`, `src/components/Reveal.tsx`.

---

## Phase 0 — Fonts (kill Inter, self-host)
- `npm install @fontsource/geist-sans @fontsource/playfair-display`
  (geist via fontsource keeps it offline-safe; confirm exact package name at install).
- In `globals.css`: import `@fontsource/geist-sans` + `@fontsource/playfair-display`
  (specific weights only: Geist 400/500/600/700, Playfair 500/600/700).
- Replace `--font-sans` / `--font-display` tokens:
  - `--font-sans: 'Geist', ...` (no Inter Tight, no Inter)
  - `--font-display: 'Playfair Display', Georgia, serif`
- Remove all `Inter` / `Inter Tight` references in CSS and any comments.

## Phase 1 — Design tokens (radius + size discipline)
In `globals.css` `@theme` and `styles.css` `:root`, change:
- `--radius: 12px` (was 20px) — cards, panels, hero.
- `--radius-sm: 8px` (was 14px) — inputs, buttons, small elements.
- Drop full-pill (`999px`) on buttons → `8px` (professional, per "border radius into
  8 or 12px"). Chips/badges: `8px`.
- Hero / neighbourhood-band radius `28px` → `16px` (slightly soft, not round).
- Keep one radius scale, locked: 12px containers / 8px controls.

## Phase 2 — Standard type scale (no oversized H1)
Per v1 skill: "first heading should not scream." Replace the big `clamp()` scales:
- h1: `clamp(1.75rem, 3vw, 2.25rem)` (was up to 3.4rem) — ~28–36px.
- h2: `clamp(1.35rem, 2.2vw, 1.6rem)` (~22–26px).
- h3: `1.125rem` (18px).
- body: `1rem` (16px), line-height 1.6, body max-width ~65ch.
- Small/labels: `0.8125–0.875rem`.
- Display headings (page titles) use Playfair; keep weight 600–700, tight tracking
  but moderate size. Hero h1 max 2 lines, subtext ≤ 20 words (already true).
- Add `font-feature-settings` tuned for the new fonts.

## Phase 3 — Buttons & inputs (smaller, tighter)
- Buttons: padding `0.5rem 1rem` (was 0.7–1.25rem), font `0.9rem`, radius `8px`,
  line-height 1. Not full-width unless full-width is the intent (auth form only).
- Inputs/selects/textarea: explicit comfortable height ~`42px` via `padding: 0.5rem
  0.75rem` (was 0.6–0.7rem + loose line-height that made them tall); radius `8px`.
- Search fields, filter fields, auth fields all inherit the same control height.
- Keep `:active` scale(0.98) and focus ring; ensure CTA contrast (white on teal) passes.

## Phase 4 — Mobile-first responsive rebuild
Current CSS uses **desktop-first** `max-width` collapses. Rewrite the responsive blocks
to **mobile-first**: base styles = mobile (single column, `px-4`, `py-8`, full-width),
then `@media (min-width: 768px)` / `1024px` / `1280px` step up to multi-column.
- Header nav: base = hidden behind toggle; `≥768px` = inline row.
- Grids (property-grid, listing, property-detail-grid, footer, editorial-split,
  gallery): base single column; `≥768/900/1024px` multi-column.
- Verify NO horizontal scroll at 360px and 390px widths.

## Phase 5 — Editorial-Luxury polish + verify
- Base surface: refined neutral (keep cool off-white `#f6f7f7` or shift to soft ivory
  `#fafaf8` for editorial warmth — one palette, locked).
- Keep teal accent `#0c615a`; ensure it is the ONLY accent.
- Subtle film-grain overlay already present — keep, ensure `pointer-events:none`,
  fixed, low opacity.
- Header: keep glass but tighten height to ~60px, sharper radius.
- Verify with real evidence:
  - `NODE_OPTIONS=... npx tsc --noEmit` → clean
  - `npx eslint <changed files>` → 0 errors
  - `npx next build` → exit 0
  - Live HTTP 200 on `/`, `/properties/search`, `/projects`, `/locations` on :3000;
    screenshot at 390px (mobile) and 1280px (desktop) to confirm no oversized
    buttons/type, radii ≤ 12px, Inter gone.

---

## Out of scope (not changed unless you say so)
- Dashboard (`(dashboard)`) routes — they use daisyUI admin components; untouched.
- Copy/content, routes, data shapes, generated hero images (kept).
- Color identity (teal stays).

## Risk notes
- `@fontsource/geist-sans` vs `geist` npm package: will verify the exact installable
  name at Phase 0; fallback to `@fontsource/outfit` for sans if geist package name
  differs. Either way: NO Inter.
- Mobile-first rewrite touches many selectors; will keep desktop appearance identical
  to current, only restructuring the breakpoints.
