# Design System Master File — RealEstate.om (v2)

> **LOGIC:** When building a specific page, first check `design-system/realestate-om/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** RealEstate.om — verified property portal for Oman
**Category:** Real Estate / Property / Editorial-luxury
**Vibe:** Trust-first, calm, modern. One teal accent, cool neutrals, soft hue-tinted shadows, motion via transform + opacity only.

---

## 1. Color Tokens (canonical)

The backend writes CSS custom properties at runtime from CMS theme settings. The values below are the **editorial-luxury defaults** baked into the codebase; they will be overridden at runtime by SiteSettings.theme.

### 1.1 Base palette (cool neutrals)

| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `--bg` | `#F6F7F7` | `#0E1416` | Page background |
| `--surface` | `#FFFFFF` | `#162023` | Card / panel |
| `--surface-2` | `#F4F6F6` | `#1D282C` | Hover, subtle alt rows |
| `--text` | `#1B2227` | `#E7EDEE` | Primary text |
| `--muted` | `#5B6770` | `#93A3A8` | Secondary text |
| `--border-color` | `#E3E9E8` | `#273539` | Hairlines, dividers, soft borders |

### 1.2 Accent (single teal family)

| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `--primary` | `#146356` | `#19B3A6` | Primary actions, links, brand |
| `--primary-600` | `#0F4D42` | `#16A093` | Hover state |
| `--primary-700` | `#0C3A33` | `#138A7E` | Active / pressed |
| `--accent` | `#0EA5A0` | `#2DD4BF` | Highlight, pulse, badge dot |

### 1.3 Status (semantic)

| Token | Hex | Token | Hex |
|-------|-----|-------|-----|
| `--info` | `#1F6FEB` | `--info-soft` | `rgba(31,111,235,.1)` |
| `--success` | `#12815A` | `--success-soft` | `rgba(18,129,90,.1)` |
| `--warning` | `#B45309` | `--warning-soft` | `rgba(180,83,9,.1)` |
| `--danger` | `#B42318` | `--danger-soft` | `rgba(180,35,24,.1)` |
| `--primary-soft` | `rgba(12,97,90,.08)` | `--primary-line` | `rgba(12,97,90,.25)` |

### 1.4 DaisyUI mapping (for components that need btn / menu etc.)

| daisyUI key | Hex | Notes |
|------------|-----|-------|
| `base-100` | `#FFFFFF` | Light surface |
| `base-200` | `#F5F7F7` | Light alt |
| `base-300` | `#E7ECEC` | Light border |
| `base-content` | `#1B2227` | Body text |
| `primary` | `#146356` | Same as CSS `--primary` (canonical brand) |
| `primary-content` | `#FFFFFF` | |
| `secondary` | `#1F8473` | Lighter green |
| `accent` | `#146356` | Same as primary |
| `info` | `#1F6FEB` | |
| `success` | `#12815A` | |
| `warning` | `#B45309` | |
| `error` | `#B42318` | |

> **Token namespaces — read this before editing components.**
> There are **two** token namespaces and the CMS runtime override (`<style id="backend-theme">`, built by `src/lib/siteSettings.ts → themeToCssVars`) writes **both**:
> 1. **daisyUI tokens** (`--color-primary`, `--color-base-100`, …) consumed by Tailwind/daisyUI utility classes.
> 2. **Bespoke tokens** (`--primary`, `--bg`, `--surface`, `--surface-2`, `--text`, `--border-color`, `--primary-600/700`, `--accent`) consumed by the hand-written component classes in `src/app/(frontend)/styles.css` (`.btn-primary`, `.card`, `.hero`, …).
>
> Both namespaces are kept in sync from the same `SiteSettings.theme` values, so a CMS theme change recolors the **entire** app. **Do not introduce a third source of truth** and do not hard-code brand hexes in components — use the semantic tokens above. The canonical brand primary is **`#146356`** (shared by §1.2, §1.4, `DEFAULT_THEME`, and the layout viewport fallback).

---

## 2. Typography

### 2.1 Fonts (self-hosted, offline-safe)

- **Display (headings):** Google Sans (already imported). Weight 600 for H1/H2; 600 for H3/H4.
- **Body / UI:** Noto Sans (already imported). 400/500/600/700.
- **Optional numerics (prices, counters):** Google Sans with `font-feature-settings: "tnum"` for tabular figures.

> Do not switch to Cinzel/Josefin Sans — the existing Google Sans/Noto Sans pairing is already editorial, has full Arabic-fallback via Noto Sans Arabic if added, and avoids Google Fonts runtime requests.

### 2.2 Scale (restrained, hierarchy through weight + size, not shouting)

| Token | Size | Usage |
|-------|------|-------|
| `--text-xs` | 0.75rem | Meta, badge, eyebrow |
| `--text-sm` | 0.875rem | Body small, label |
| `--text-base` | 1rem | Body |
| `--text-lg` | 1.125rem | Lead paragraph, card title |
| `--text-xl` | 1.25rem | H3 / card heading |
| `--text-2xl` | 1.5rem | H2 |
| `--text-3xl` | 2rem | Display / counter |
| `--text-4xl` | 2.5rem | Hero stat |
| H1 | `clamp(1.75rem, 3vw, 2.25rem)` | Page title |
| H2 | `clamp(1.35rem, 2.2vw, 1.6rem)` | Section heading |
| H3 | `1.125rem` | Card / subsection |
| H4 | `0.95rem` | Label group |

### 2.3 Line-height / tracking

- Body: 1.6
- Heading: 1.12–1.15
- Tracking headings: `-0.01em` (H1/H2 tighter: `-0.015em`)
- Display: `-0.02em` to `-0.03em`
- Eyebrows: `0.16em` uppercase `0.78rem`

---

## 3. Spacing, Radii, Shadows, Motion

### 3.1 Spacing (4px base, in rem)

| Token | Value | Usage |
|-------|-------|-------|
| `--space-1` | `0.25rem` | Tight gaps |
| `--space-2` | `0.5rem` | Inline |
| `--space-3` | `0.75rem` | Small |
| `--space-4` | `1rem` | Default |
| `--space-5` | `1.5rem` | Section |
| `--space-6` | `2rem` | Large gap |
| `--space-7` | `3rem` | Section margin |
| `--space-8` | `4rem` | Block margin |

### 3.2 Radii

- `--radius-sm`: **8px** — buttons, inputs, chips
- `--radius`: **12px** — cards, panels
- `--radius-lg`: **16px** — hero, neighborhood band
- `--radius-pill`: **999px** — status pills, hero badge (only for status; everything else stays rectangular)

### 3.3 Shadows (never pure black, always hue-tinted)

- `--shadow-soft`: `0 1px 2px rgba(15,23,32,.04), 0 10px 28px -14px rgba(15,23,32,.18)`
- `--shadow-lift`: `0 2px 6px rgba(15,23,32,.05), 0 20px 44px -20px rgba(15,23,32,.24)`
- `--shadow-glass`: `inset 0 1px 0 rgba(255,255,255,.35), 0 8px 28px -12px rgba(15,23,32,.22)`

### 3.4 Motion

- Easing: `cubic-bezier(0.32, 0.72, 0, 1)` (haptic, defined as `--ease-haptic`)
- Durations: micro 150ms, default 200ms, hover-lift 350ms, reveal 700ms
- Animate **only** `transform` + `opacity` + `filter`
- Respect `prefers-reduced-motion`

---

## 4. Layout & Components

### 4.1 Container

- Max-width: 1280px
- Page padding: `clamp(1rem, 3vw, 1.5rem)` horizontal; `2.5rem 1.25rem 4rem` vertical
- Section gap: 4rem (--space-8)

### 4.2 Header (sticky glass bar)

- 60px tall, sticky top, `backdrop-filter: saturate(180%) blur(16px)`, white/72%
- Brand: 800 weight, `letter-spacing: -0.04em`, span in primary
- Nav: 500 weight, 0.9rem, hover = primary tint background; active = primary-soft + primary text
- Mobile: slide-down panel behind backdrop

### 4.3 Buttons

- `.btn-primary`: bg --primary, white text, soft teal shadow, lift -1px on hover
- `.btn-ghost`: bg --surface, 1px border, hover border becomes primary, text primary
- Height: 42px, padding 0 1.1rem, radius --radius-sm, font-weight 600, 0.9rem
- Active: `transform: scale(0.97)`

### 4.4 Cards (property)

- bg --surface, 1px border, --radius, --shadow-soft
- Hover: lift -4px, shadow becomes --shadow-lift, border becomes --primary-line
- Image: aspect 4/3, overflow hidden, image scale(1.05) on parent hover over 600ms

### 4.5 Filter panel

- Surface card, sticky on desktop (top: 88px), collapsible on mobile

### 4.6 Dashboard shell

- 2-col grid 250px 1fr desktop, stacked mobile
- Sidebar: surface card, sticky top 88px, grouped nav with uppercase 0.08em labels

### 4.7 Hero

- Full-bleed on mobile, 1280px rounded card on desktop
- min-height: `min(72dvh, 620px)`

### 4.8 Empty / loading / toast / skeleton

- Empty: 1px dashed border, icon container 64x64 with primary-soft bg, centered text
- Skeleton: 1.4s shimmer
- Toast: fixed bottom-right, slide-up 250ms

---

## 5. Patterns

### 5.1 Landing (home)
1. Hero
2. Browse by location (chip cloud)
3. Featured properties (3-col grid)
4. Editorial split (why us + lifestyle image)
5. Latest listings (3-col grid)
6. Neighbourhood band

### 5.2 Search results
- Filter sidebar (sticky)
- Toolbar: title + count + sort + active filter chips
- Grid + Pagination

### 5.3 Property detail
- Breadcrumb
- Gallery: 2-col / 2-row asymmetric
- Title row + price + purpose tag
- 4-col facts grid
- Sidebar with sticky enquiry form

### 5.4 Dashboard
- Page header with title + actions
- Stat grid
- Section cards
- Table view with horizontal scroll wrapper on mobile

---

## 6. Anti-Patterns (DO NOT)

- Emojis as icons — use Lucide / Heroicons / inline SVG
- Mixing flat and skeuomorphic randomly
- Layout-shifting hovers (no scale on whole card; use lift only)
- Instant state changes (always 150–300ms transition)
- Pure black shadows (use hue-tinted rgba)
- Mixing fonts per page
- Raw hex in components — use semantic tokens
- Focus rings removed
- Hover-only interactions

---

## 7. Pre-Delivery Checklist

- [ ] No emojis as icons — use SVG only
- [ ] cursor-pointer on all clickable elements
- [ ] Hover states with smooth transitions (150–300ms)
- [ ] Light + dark mode contrast ≥ 4.5:1
- [ ] Focus states visible for keyboard nav
- [ ] prefers-reduced-motion respected
- [ ] Responsive at 375px / 768px / 1024px / 1440px
- [ ] No horizontal scroll on mobile
- [ ] DaisyUI theme tokens map to CSS variables
- [ ] Backend theme override applied via <style id="backend-theme">