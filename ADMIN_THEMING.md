# Admin Theming — Update-Safe Override Contract

**Applies to:** Payload v3 Admin (`/admin`) in this repo
**Status:** Canonical pattern — DO NOT violate. Follow this so `npm i payload@x` never wipes your admin branding.

---

## 0. The one rule

> **Never edit a Payload-generated file.** Edit only the empty `custom.scss` hook and use config-level `admin.*` options. Everything else (layouts, import maps, `[[...segments]]` pages) is regenerated and will overwrite your changes on upgrade.

---

## 1. What is safe vs what gets wiped

| File | Source | Safe to edit? | Why |
|---|---|---|---|
| `src/app/(payload)/layout.tsx` | **Payload-generated** | ❌ NO | Banner: "COULD BE REWRITTEN AT ANY TIME." Editing here = lost on next `payload generate` / upgrade. |
| `src/app/(payload)/admin/[[...segments]]/page.tsx` | **Payload-generated** | ❌ NO | Same. |
| `src/app/(payload)/admin/importMap.js` | **Payload-generated** | ❌ NO (managed by `npm run generate:importmap`) | Your custom components go into the import map via config, not by hand-editing this file. |
| `src/app/(payload)/custom.scss` | **Project-owned hook** | ✅ YES | Imported by the generated layout. The import line persists across upgrades; the file content is yours. **This is the sanctioned override entry point.** |
| `src/payload.config.ts` → `admin.*` | Project config | ✅ YES | `admin.components`, `admin.theme`, etc. are the supported, version-stable API. |

**Key insight:** the `import './custom.scss'` line lives *inside* the generated `layout.tsx`. As long as you only fill the file (never the import line), your overrides survive because the import itself is part of Payload's template and stays present after regeneration.

---

## 2. The override entry point: `custom.scss`

`src/app/(payload)/custom.scss` is currently **empty (0 bytes)** — no admin branding is applied yet. It is imported by `src/app/(payload)/layout.tsx:10`:

```ts
import './custom.scss'
```

SCSS compiles correctly: `@payloadcms/next` pins `sass@1.77.4` as a dependency, and the layout already imports `.scss`, so no extra build config is needed.

### 2a. Preferred method — override design tokens (forward-compatible)

Payload v3 theming is driven by CSS custom properties. These tokens are stable across versions (they are the public theming API), unlike internal class names such as `.css-1a2b3c` which change between releases. Targeting tokens means your theme keeps working after a Payload upgrade.

Confirmed token names in the installed package (`node_modules/@payloadcms/ui/dist/scss/vars.scss`):

- `--theme-bg` — app background
- `--theme-elevation-0…1000` — surface/elevation ramp (panels, borders, text-on-bg)
- `--theme-success-500/600` — primary action color (used for primary buttons)
- `--theme-error-50/100/400/500` — danger states
- `--theme-input-bg` — input/field background
- `--theme-text` — base text color
- `--style-radius-s`, `--style-radius-m` — corner radii
- `--font-body` — base font family

### 2b. Token overrides — the full set (fonts, colors, radii, borders)

`custom.scss` overrides **design tokens only** for colors, font, radii, and borders. This reskins Payload's admin chrome (sidebar, primary buttons, inputs, borders, radii) to the app's deep-teal palette **without touching Payload source**.

Key facts (verified against the installed package):
- `--theme-success-500` resolves to `var(--color-success-500)` — Payload's theme is **daisyUI-driven**, so setting `--color-success-500` (and the `--theme-success-*` ramp) drives the primary accent. The live app's teal is `#0c615a`.
- `--theme-border-color` defaults to `--theme-elevation-150`, so overriding that token themes most borders.
- `--font-body` is the single font token Payload consumes; `--font-body: 'Noto Sans'` reskins the entire admin (Inter is banned by the design skills).
- Radius scale is locked to one system: `--style-radius-s: 8px`, `-m: 12px`, `-l: 16px`.

See `src/app/(payload)/custom.scss` for the authoritative, build-verified token block.

### 2c. Shadows, borders, focus — class overrides (semi-update-safe)

Tokens cannot theme **box-shadows** — Payload hardcodes `rgba(0,0,0,…)` shadows (e.g. `0 7px 14px 0 rgb(0 0 0 / 5%)`), with no shadow token. To apply the editorial-luxury soft, hue-tinted shadows (per `high-end-visual-design` §2 and `redesign-existing-projects` "generic box-shadow"), `custom.scss` targets **stable semantic classes** (`.btn`, `.card`, `.popup`, `.tooltip`, `.field-type`, `.table`, `.app-header`, `.nav`) — never hashed `css-*` utilities.

Skills constraints enforced in the stylesheet:
- **No pure-black shadows** → all shadows tinted to teal/charcoal (`$shadow-soft`, `$shadow-lift`).
- **One accent, saturation < 80%, no AI-purple** → teal only (matches app, color lock).
- **Shape consistency lock** → single radius scale.
- **Visible focus ring + tactile `:active` press** → `outline: 2px solid var(--theme-success-500)` + `translateY(1px)` on `.btn:active`.

Class-based overrides are **semi-update-safe**: semantic class names are stable, but Payload may change a selector's specificity on upgrade. **Re-test after every Payload upgrade** (token overrides survive; class overrides may need a tweak).

---

## 3. Component-level overrides (config, not files)

For structural changes (custom nav, views, login, dashboard widgets), use the supported config API and let `generate:importmap` wire them:

```ts
// src/payload.config.ts
admin: {
  user: Users.slug,
  importMap: { baseDir: path.resolve(dirname) },
  components: {
    // e.g. nav: NavComponent,
    // beforeNavLinks: [...],
    // afterNavLinks: [...],
  },
}
```

Then run `npm run generate:importmap` — do **not** hand-edit `admin/importMap.js`.

---

## 4. Pre-upgrade / post-upgrade checklist

Before bumping Payload (`npm i payload@x @payloadcms/*@x`):

- [ ] Confirm `src/app/(payload)/custom.scss` still exists and is imported (it should — it's in the template).
- [ ] Run `npm run generate:importmap` after the upgrade.
- [ ] Visually load `/admin` and check brand colors/radii still apply.
- [ ] If token overrides changed names in the new version, grep `node_modules/@payloadcms/ui/dist/scss/vars.scss` and re-align `custom.scss`.

---

## 5. Anti-patterns (do not do these)

- ❌ Editing `src/app/(payload)/layout.tsx` to add CSS imports or components.
- ❌ Hand-editing `src/app/(payload)/admin/importMap.js`.
- ❌ Styling Payload internals via hashed `css-*` class names as the primary mechanism.
- ❌ Copying Payload's `layout.tsx` out of the `(payload)` group to "own" it (you then have to maintain it forever and lose upstream fixes).

---

## 6. Frontend colors are BACKEND-DRIVEN (separate from `/admin` theming)

The **public frontend + dashboard chrome** get their colors from the `site-settings → theme` group (super-admin editable, public-readable). This is a different mechanism from the Payload `/admin` `custom.scss` above:

- `src/globals/SiteSettings.ts` — `theme` group (primary/dark/light, base100-300, success/warning/error/info, radii, fonts) + a `beforeChange` hook that enforces brand rules (hex, saturation ≤80%, no AI-purple, radius scale) via `src/lib/themeValidation.ts`.
- `src/lib/siteSettings.ts` — `getSiteSettings()` + `themeToCssVars()` (the only place mapping `theme.*` → CSS custom properties).
- `(frontend)/layout.tsx` & `(dashboard)/layout.tsx` — inject `<style id="backend-theme">` setting `--color-*`/`--radius-*`/`--font-*`, overriding the static `globals.css` daisyUI defaults at runtime. `generateViewport` themeColor is read from the backend too.

**Why this is safe:** it sets daisyUI v5 CSS custom properties (the public theming API), never forks the theme file — survives Payload/daisyUI upgrades.

**Scope boundary:** the Payload **`/admin`** surface stays on `custom.scss` (not backend-driven) so the admin stays usable even if theme data is missing. See `PHASED_PLAN_BACKEND_DRIVEN_THEME.md`.

**Test:** `npm run test:int` runs `tests/int/themeValidation.int.spec.ts` (pure, no DB) covering the validation guardrails.
