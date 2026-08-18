# PHASED PLAN — Phase 0: Wire up Tailwind CSS v4 (currently dead)

## Context
`tailwindcss@4.3.3` and `@tailwindcss/postcss@4.3.3` are installed, but Tailwind is
**not actually active**: `postcss.config.mjs` has empty `plugins: []`, and there is **no**
`@import "tailwindcss"` / `@tailwind` directive anywhere in `src`. The entire UI is the
hand-written `src/app/(frontend)/styles.css` (798 lines), imported directly by both the
`(frontend)` and `(dashboard)` layouts. Components use custom class names
(`.btn-primary`, `.auth-form`), not Tailwind utilities.

Goal of Phase 0: turn Tailwind v4 on properly (PostCSS + CSS entry) **without breaking**
the existing custom stylesheet, so daisyUI (Phase 1) and utility classes can be used later.
This is infrastructure only — no visual change expected.

## Phase 0 plan

### Step 1 — Fix PostCSS config (Tailwind v4 way)
Replace `postcss.config.mjs` contents with:
```js
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
}
```
No `tailwind.config.js` is needed for v4 (config is CSS-based via `@theme`).

### Step 2 — Create a CSS entry that activates Tailwind and keeps custom CSS
Create `src/app/(frontend)/globals.css`:
```css
@import 'tailwindcss';
@import './styles.css';
```
This loads Tailwind's reset/utilities/layers, then the existing custom design-system CSS
on top (so current look is preserved). Custom CSS that uses bare class names still works.

### Step 3 — Point layouts at the new entry
- `src/app/(frontend)/layout.tsx`: change `import './styles.css'` → `import './globals.css'`.
- `src/app/(dashboard)/layout.tsx`: change `import './../(frontend)/styles.css'` →
  `import './../(frontend)/globals.css'`.

### Step 4 — Verify (no visual regression, Tailwind now active)
- `npx tsc --noEmit` → 0 errors.
- `npm run lint` → 0 new errors.
- `npm run build` → completes (proves Tailwind v4 + Turbopack pipeline works; this is the
  real gate since Tailwind was previously unused).
- Confirm the dev server still serves the header/forms with the existing styling intact
  (CSS ordering: tailwind first, custom after → custom wins on equal specificity, no change).

## Notes / out of scope
- Phase 0 does NOT add daisyUI or any utility classes yet — that's Phase 1.
- `styles.css` is kept as-is (no rewrite). We only add an import layer.
- If `build` surfaces a Tailwind v4 + Turbopack quirk, fall back to keeping styles.css
  imported and importing globals.css that only does `@import 'tailwindcss'` in the layout
  alongside styles.css.
