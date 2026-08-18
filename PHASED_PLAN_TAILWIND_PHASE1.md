# PHASED PLAN — Phase 1: Add daisyUI (Tailwind v4 plugin) + migrate customer UI

## Context
Phase 0 turned Tailwind v4 on (PostCSS + `globals.css` importing `styles.css`). The frontend
UI is still the hand-written `styles.css` using custom class names (`.btn-primary`,
`.auth-form`, `.auth-input`). Per decision, we adopt **daisyUI v5** (CSS-only Tailwind plugin,
light, no JS runtime) to get good-looking, accessible buttons/forms/themes cheaply.

Package manager: **npm** (only npm on PATH; `package-lock.json` present; `pnpm` engine hint
is not installed). daisyUI v5 is a Tailwind v4 plugin enabled via `@plugin "daisyui"` in CSS.

## Goal
- Install daisyUI and enable it in `globals.css` with a teal theme matching the existing
  brand (`--primary: #0f766e`).
- Migrate the customer-facing components/pages we built (the "not good" forms/buttons) to
  daisyUI semantic classes (`btn`, `input`, `label`, `card`, `dropdown`). Keep `styles.css`
  loaded as fallback so nothing regresses.
- Verify with tsc + lint + build (the build is the real gate for the Tailwind+daisyUI pipeline).

## Phase 1 steps

### Step 1 — Install
- `npm install daisyui` (adds to dependencies; uses existing package-lock).

### Step 2 — Enable daisyUI in globals.css
Replace `src/app/(frontend)/globals.css` with:
```css
@import 'tailwindcss';
@plugin 'daisyui' {
  themes: custom --default;
}
@theme {
  --color-primary: #0f766e;
  --color-primary-content: #ffffff;
}
@import './styles.css';
```
- If the `@plugin` custom-theme block errors, fall back to built-in `emerald` theme:
  `@plugin 'daisyui' { themes: emerald --default; }` (emerald ≈ teal, close to #0f766e).
- `styles.css` stays imported last so existing custom classes still apply (no regression).

### Step 3 — Migrate customer components to daisyUI classes
- `src/components/Header.tsx`: Login/Sign up → `btn btn-ghost btn-sm` / `btn btn-primary btn-sm`;
  user-menu → daisyUI `dropdown` (accessible menu with `Dashboard` + `Logout`).
- `src/components/LogoutButton.tsx`: `className="btn btn-ghost btn-sm"`.
- `src/components/SaveSearchForm.tsx`: `label` + `input input-bordered` + `btn btn-primary`.
- `src/components/ProfileForm.tsx`: `label` + `input input-bordered` + `btn btn-primary`;
  error → `text-error`, success → `text-success`.
- `src/components/SavedSearchDeleteButton.tsx`: `btn btn-ghost btn-sm`.
- `src/components/MarkAllReadButton.tsx`: `btn btn-ghost btn-sm`.

### Step 4 — Lightly restyle the 3 customer pages' containers
- `saved-searches/page.tsx`, `notifications/page.tsx`, `profile/page.tsx`: wrap key blocks in
  `card bg-base-100 shadow` / use `divider` where natural. Keep markup minimal; no rewrite.

### Step 5 — Verify
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → 0 new errors.
- `npm run build` → compiles (proves daisyUI + Tailwind v4 + Turbopack pipeline works).
- (Optional, DB slow) live check: customer forms render with daisyUI styling, dropdown menu
  opens/closes, no layout breakage.

## Notes / out of scope
- No rewrite of the 798-line `styles.css` — keep as fallback layer.
- Other frontend pages (property cards, hero, etc.) untouched this phase; migrated later if desired.
- daisyUI is CSS-only → no new client JS/runtime deps beyond the npm package.
- If `@plugin` custom theme syntax fails build, use the `emerald` built-in fallback (documented).
