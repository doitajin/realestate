# Map Integration — Phased Plan

## Goal
1. **Admin property editor**: when adding/editing a property, the user enters latitude/longitude **and** pins the location on an interactive **OpenStreetMap** map (click-to-drop pin, drag to adjust). The pin writes back into the existing `latitude` / `longitude` / `mapZoom` fields so they stay queryable/indexed.
2. **Settings**: add a **multiple map implementation** configuration to `SiteSettings` so the public-facing map provider is selectable (OpenStreetMap/Leaflet, Google Maps, MapLibre) with credentials, default center, and zoom — decoupling the rendering engine from the data.

## Current state (verified)
- `src/collections/Properties.ts:374-391` — Geographic fields `latitude`, `longitude`, `mapZoom`, `locationPrecision`, `locationAccuracy` (plain numbers, no UI).
- `src/globals/SiteSettings.ts` — global settings (no map config yet).
- `src/app/(frontend)/properties/[slug]/page.tsx:136-162` — static OSM iframe embed (read-only).
- No `leaflet` / `react-leaflet` dependency; no custom admin components; no `components:` usage in collections/globals yet.
- Alias `@/*` → `./src/*`. Payload `3.88`, Next `16`, React `19`.

## Design decisions
- **Admin picker = OpenStreetMap via plain `leaflet`** (not react-leaflet) — avoids React 19 peer-dep friction and keeps the component a single `useEffect`-driven client component. Leaflet is free, no API key.
- **Custom field component = a `ui` field** placed in the Geographic section. It does NOT own its own data; it reads/writes the sibling `latitude`, `longitude`, `mapZoom` via Payload's `useForm()` + `setFieldValue`. This preserves existing indexed fields and queries unchanged.
- **Two-way sync**: lat/lng number inputs stay visible & editable; the map reflects them and edits them on click/drag.
- **Settings provider switch** drives the **public frontend** map (`MapView` component) and the picker's default center/zoom. Google/MapLibre branches lazy-load their SDK only when selected and a key/style is present; OSM is the default and always works.
- Markers/tiles use OSM by default for the admin picker regardless of chosen public provider (so the admin never hard-fails on a missing Google key).

---

## Phase 0 — Dependencies
- `npm i leaflet` and `npm i -D @types/leaflet`.
- `npm i maplibre-gl` (used only when the MapLibre public provider is selected; lazy-imported so it never breaks boot).
- Google Maps uses `@googlemaps/js-api-loader` (lazy) — add `npm i @googlemaps/js-api-loader`. (Optional; can be deferred — OSM + MapLibre cover "multiple implementations".)
- Import `leaflet/dist/leaflet.css` inside the admin picker component (client-only).

## Phase 1 — Site Settings: map provider config
File: `src/globals/SiteSettings.ts` — add a `maps` group after `currency`:

```ts
{
  name: 'maps',
  type: 'group',
  label: 'Map Integration',
  admin: { description: 'Select the map engine used on the public site and the admin location picker defaults.' },
  fields: [
    {
      name: 'provider',
      type: 'select',
      defaultValue: 'osm',
      required: true,
      options: [
        { label: 'OpenStreetMap (Leaflet)', value: 'osm' },
        { label: 'Google Maps', value: 'google' },
        { label: 'MapLibre GL', value: 'maplibre' },
      ],
    },
    { name: 'googleMapsApiKey', type: 'text', admin: { condition: (d: any) => d?.maps?.provider === 'google' } },
    { name: 'maplibreStyleUrl', type: 'text', admin: { condition: (d: any) => d?.maps?.provider === 'maplibre' } },
    { name: 'defaultCenterLat', type: 'number', defaultValue: 23.588, min: -90, max: 90 },
    { name: 'defaultCenterLng', type: 'number', defaultValue: 58.405, min: -180, max: 180 },
    { name: 'defaultZoom', type: 'number', defaultValue: 12, min: 0, max: 22 },
  ],
}
```
- Run `npm run generate:types` so `payload-types.ts` gains `SiteSettings['maps']`.
- Add a small helper `src/lib/map/settings.ts`:
  ```ts
  export async function getMapSettings(req?) {
    const payload = await getPayload({ config }) // or fetch('/api/globals/site-settings')
    const s = await payload.findGlobal({ slug: 'site-settings' })
    return s?.maps ?? { provider: 'osm', defaultCenterLat: 23.588, defaultCenterLng: 58.405, defaultZoom: 12 }
  }
  ```
  Used by the admin picker (for default center/zoom) and the frontend `MapView`.

## Phase 2 — Admin property location picker (OpenStreetMap)
1. Create `src/components/admin/PropertyLocationPicker.tsx` ('use client'):
   - Props: Payload `FieldClientComponent` (unused `value`/`onChange` for a `ui` field).
   - `const { setFieldValue } = useForm()` and `const lat = useFormFields(([f]) => f.latitude?.value)` / `lng` / `zoom`.
   - `useEffect` (client only): init `L.map(el, { center: [lat||defaultLat, lng||defaultLng], zoom })`, `L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution })`; add a draggable marker; on `click`/`dragend` call `setFieldValue({ path:'latitude', value })` / `'longitude'` / `'mapZoom'`.
   - Guard `window` (Leaflet) — component is client; wrap map init in `useEffect` so SSR is safe. Optional `dynamic(..., { ssr:false })` wrapper if Next complains.
   - `import 'leaflet/dist/leaflet.css'`. Fix default marker icon path (Leaflet + bundlers) by setting `L.Icon.Default` URLs or using a CDN marker.
2. Register in `src/app/(payload)/admin/importMap.js`:
   ```js
   import { PropertyLocationPicker } from '@/components/admin/PropertyLocationPicker'
   // inside importMap:
   "@/components/admin/PropertyLocationPicker#PropertyLocationPicker": PropertyLocationPicker,
   ```
   Then run `npm run generate:importmap` to confirm (it auto-adds if path resolves; the manual import is the safety net).
3. Wire into `src/collections/Properties.ts` Geographic section (after `locationAccuracy`, ~line 407):
   ```ts
   {
     name: 'mapPicker',
     type: 'ui',
     admin: { components: { Field: { path: '@/components/admin/PropertyLocationPicker#PropertyLocationPicker' } } },
   }
   ```
   Keep `latitude`/`longitude`/`mapZoom` visible (editable) so the map and the inputs stay in sync.

## Phase 3 — Frontend map by provider
1. Create `src/components/map/MapView.tsx` ('use client'): a single component that switches on `provider`:
   - `osm` → Leaflet map + marker (reuse pattern from Phase 2).
   - `maplibre` → lazy `maplibre-gl` `Map` with `style` from settings (falls back to OSM raster if no style URL).
   - `google` → lazy `@googlemaps/js-api-loader` `Map` (renders nothing / OSM fallback if no API key).
   - Props: `{ lat, lng, zoom?, provider?, googleKey?, maplibreStyle?, className? }`.
2. Replace the static iframe in `src/app/(frontend)/properties/[slug]/page.tsx:136-162` with `<MapView lat={p.latitude} lng={p.longitude} zoom={p.mapZoom} {...settings} />`, reading `maps` from `getMapSettings()`.
3. (Optional, same phase) Add `<MapView>` to `PropertyCard.tsx` for listing thumbnails — defer if scope creeps.

## Phase 4 — Verification gate
Run in order (all must be green before claiming done):
1. `npm run generate:types` — `SiteSettings.maps` present in `payload-types.ts`.
2. `npm run generate:importmap` — `PropertyLocationPicker` entry exists; no missing-component errors.
3. `npx tsc --noEmit` — 0 errors.
4. `npx eslint .` — 0 errors.
5. `npm run build` — production build succeeds.
6. Manual smoke (dev server): create/edit a property → map renders, click drops pin, `latitude`/`longitude` update; save & reopen shows pin; public property page renders the chosen provider; switching `SiteSettings.maps.provider` changes the public map engine.

## Files touched
- `package.json` (deps: `leaflet`, `@types/leaflet`, `maplibre-gl`, `@googlemaps/js-api-loader`)
- `src/globals/SiteSettings.ts` (new `maps` group)
- `src/lib/map/settings.ts` (new helper)
- `src/components/admin/PropertyLocationPicker.tsx` (new)
- `src/app/(payload)/admin/importMap.js` (new import + map entry)
- `src/collections/Properties.ts` (new `ui` `mapPicker` field)
- `src/components/map/MapView.tsx` (new)
- `src/app/(frontend)/properties/[slug]/page.tsx` (swap iframe → `MapView`)
- `src/payload-types.ts` (regenerated)

## Assumptions (adjust if wrong)
- Admin picker always uses OSM/Leaflet (no key required); the **settings provider** controls the **public** map engine.
- Default map center = Muscat, Oman (23.588, 58.405) unless overridden in settings.
- Google Maps branch requires an API key in settings; without it the public map gracefully falls back to OSM.
